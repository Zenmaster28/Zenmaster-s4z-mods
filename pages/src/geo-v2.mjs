import * as Common from '/pages/src/common.mjs';
import * as Elevation from './elevation-v2.mjs';
import * as Fields from '/pages/src/fields.mjs';
import * as zen from './segments-xCoord.mjs';

const doc = document.documentElement;
const defaults = {
    // v0.13.0...
    profileOverlay: true,
    mapStyle: 'default',
    tiltShift: false,
    tiltShiftAmount: 80,
    sparkle: false,
    solidBackground: false,
    transparency: 0,
    backgroundColor: '#00ff00',
    fields: 1,
    autoHeading: true,
    quality: 50,
    verticalOffset: 0,
    fpsLimit: 30,
    // v0.13.1...
    zoomPriorityTilt: true,
    // v1.0.0
    profileHeight: 20,
    routeProfile: true,
    showElevationMaxLine: true,
    maxLineColor: "#ffffff",
    maxLineType: 'dashed',
    showCurrentAltitude: false,
    showRouteMaxElevation: false,
    autoCenter: true,
    // v1.1+
    disableChat: false,
    pinSize: 1,
    showMyPin: true,
    showTeamMembers: false,
    showMarkedRiders: false,
    showFollowing: false,
    showAllRiders: true,
    showRobopacers: false,
    showRobopacersGap: true,
    showLeaderSweep: false,
    showGroups: false,
    pinColor: "#ff430e",
    pinColorTeamMember: "#ff430e",
    pinColorMarked: "#9cb7ec",
    pinColorFollowing: "#ff0080",
    colorPinsByCat: true,
    disablePinTilt: false, 
    setAthleteSegmentData: true,
    showNextSegment: true,    
    showNextSegmentFinish: false,
    showSegmentStart: true,
    showSegmentFinish: true,
    showNextPowerup: true,
    yAxisMin: 200,
    profileZoom: false,
    zoomRemainingRoute: false,
    forwardDistance: 3000,
    behindDistance: 500,
    zoomNextSegment: false,
    zoomSegmentOnlyWithinApproach: true,
    zoomNextSegmentApproach: 1000,
    disableAthletePoints: false,
    showLineAhead: false,
    distanceAhead: 1000,
    aheadLineColor: "#ff8000",
    aheadLineType: "solid",
    fontScale: 1,
    showXaxis: false,
    xAxisIncrements: 0,
    lineSize: 1.0,
    lineLength: 50,
    lineType: 'solid',
    lineTypeFinish: "[5, 10]",
    lineColor: "#ffffff",
    textColor: "#ffffff",
    colorScheme: "sauce",
    gradientOpacity: 0.7,
    segmentShadingColor: "#00ff00",
    shadingThickness: 2.5,
    segmentShading: "both",
    showPowerupArches: true,
    segmentNamePosition: "start",
    longSegmentNames: 'truncate',
    segmentTextDirection: 'top',
    showLapMarker: true,
    dataTransparency: 0,
    singleLapView: false,
    showEmphasisRiders: false,
    emphasisRiders: "",
    zoomOnMouseWheel: true,
    zoomClickAndDrag: true,
    fastUpdates: false,
    showPinPowerups: true,
    pinPuSize: 0.5,
    estimateTimeToNext: true,
    emphasisOpacity: 0.5,
    showDistanceGap: true,
    showTimeGap: true
}
Common.settingsStore.setDefault(defaults);

const settings = Common.settingsStore.get();
let worldList;
let watchdog;
let inGame;
let elProfile;
let courseId;
let routeId;
let watchingId;
let laps;

function getSetting(key, def) {
    const v = settings[key];
    return v === undefined ? def : v;
}

function changeFontScale() {
    const doc = document.documentElement;
    doc.style.setProperty('--font-scale', Common.settingsStore.get('fontScale') || 1);
    doc.style.setProperty('--dataTransparency', Common.settingsStore.get('dataTransparency'));
}

function createElevationProfile() {
    const el = document.querySelector('.elevation-profile');
    el.style.setProperty('--profile-height', 1);
    
    const elOptions = Object.fromEntries(
        Object.entries(defaults).map(([key, value]) => [
            key,
            settings[key] ?? value
        ])
    );
    elOptions.el = el;
    elOptions.worldList = worldList;
    elOptions.preferRoute = true;
    elOptions.pinPathData = zen.pins.find(x => x.name == settings.pinName)?.path || zen.pins.find(x => x.name == "New Sauce").path;
    for (const key of Object.keys(defaults)) {
        
        if (settings[key] !== elOptions[key]) {
            console.log(
                `${key}:`,
                `default=${defaults[key]}`,
                `setting=${settings[key]}`,
                `elOptions=${elOptions[key]}`
            );
        }
        if (settings[key] === undefined) {
            console.info("Setting default for", key)
            Common.settingsStore.set(key, defaults[key]);
        }
       
    }
    
    //return new Elevation.SauceElevationProfile(config);
    return new Elevation.SauceElevationProfile(elOptions);
}

function setWatching(id) {
    console.info("Now watching:", id);
    watchingId = id;    
    if (elProfile) {
        elProfile.setWatching(id);
    }
}

async function initialize() {
    let ad = await Common.rpc.getAthleteData('self');
    if (!ad) {
        // Support file replay mode too...
        ad = await Common.rpc.getAthleteData('watching');
    }
    inGame = !!ad && ad.age < 60000;
    if (!inGame) {
        
        return;
    } 
    
    if (elProfile) {
        elProfile.setAthlete(ad.athleteId);
    }
    if (!ad.watching) {
        const watching = await Common.rpc.getAthleteData('watching');
        if (watching) {
            watchingId = watching.athleteId;
        }
    }
    setWatching(watchingId || ad.athleteId);
    if (ad.state) {        
        if (elProfile) {
            await elProfile.renderAthleteStates([ad.state]);
        }
    }
}

async function applyRoute() {    
    if (routeId != null) {        
        if (elProfile) {
            await elProfile.setRoute(routeId, {laps});
        }
    } else {
        if (elProfile) {
            elProfile.clear();
        }
    }
}

async function applyCourse() {    
    if (courseId != null) {        
        if (elProfile) {
            await elProfile.setCourse(courseId);
        }
    }
}

export async function main() {
    Common.initInteractionListeners();
    Common.setBackground(settings);
    changeFontScale();
    const fieldsEl = document.querySelector('#content .fields');
    const fieldRenderer = new Fields.Renderer(fieldsEl, {fps: 1});
    const mapping = [];
    const defaults = {
        f1: 'grade',
        f2: 'altitude',
    };
    const numFields = Common.settingsStore.get('fields');
    for (let i = 0; i < (isNaN(numFields) ? 1 : numFields); i++) {
        const id = `f${i + 1}`;
        fieldsEl.insertAdjacentHTML('afterbegin', `
            <div class="field" data-field="${id}">
                <div class="key"></div><div class="value"></div><abbr class="unit"></abbr>
            </div>
        `);
        mapping.push({id, default: defaults[id] || 'time-elapsed'});
    }
    fieldRenderer.addRotatingFields({
        mapping,
        fields: Fields.fields.filter(({id, group}) => {
            const type = id.split('-')[0];
            return group === 'system' || [
                'ev', 'game-laps', 'progress', 'rt', 'el', 'grade', 'altitude', 'segment',
                'powerup'].includes(type);
        })
    });
    
    worldList = await Common.getWorldList();       
    
    elProfile = createElevationProfile();
    window.elProfile = elProfile
    window.Common = Common
    if (courseId != null) {
        doc.classList.add('explore');
        doc.querySelector('#titlebar').classList.add('always-visible');        
        await applyCourse();
        await applyRoute();
    } else {
        let settingsSaveTimeout;
        
        await initialize();
        fieldRenderer.setData({});
        fieldRenderer.render();
        Common.subscribe('watching-athlete-change', async athleteId => {
            if (!inGame) {
                await initialize();
            } else if (athleteId !== watchingId) {
                setWatching(athleteId);
            }
        });
        Common.subscribe('athlete/watching', ad => {
            fieldRenderer.setData(ad);
            fieldRenderer.render();
            elProfile.watchingData = ad;
            if (settings.showGroups) {
                ad.state.isGroup = true;
                const states = [];
                states.push(ad.state);
                elProfile.renderAthleteStates(states);
            }
            
        });        
        Common.subscribe('athlete/self/v2', ad => {
            if (ad?.state?.watchingAthleteId && ad.state.watchingAthleteId !== watchingId) {
                setWatching(ad.state.watchingAthleteId);
            }
        }, {options: {resources: ['state']}});
        setInterval(() => {
            if (inGame && performance.now() - watchdog > 30000) {
                console.warn("Watchdog triggered by inactivity");
                inGame = false;
                initialize();
            }
        }, 3333);
        if (!settings.showGroups) {
            Common.subscribe('states', async states => {
                if (!inGame) {
                    await initialize();
                }            
                
                if (elProfile) {
                    elProfile.renderAthleteStates(states);
                }
            }); 
            /*
            Common.subscribe('nearby', nearby => {
                //console.log("nearby", nearby)
                elProfile.nearby = nearby;
                return;
            });
            */
        };
        
        if (settings.showGroups) {
            Common.subscribe('groups', groups => {
                const states = [];
                const ts = Date.now();
                const maxGroupSize = Math.max(1, ...groups.map(x => x.athletes.length));
                for (let group of groups) {
                    let proportion;
                    if (group.athletes.length > 1) {
                        proportion = (group.athletes.length - 1) / (maxGroupSize);
                    } else {
                        proportion = 0;
                    }
                    let groupState;
                    if (group.watching) {
                        continue;
                        groupState = group.athletes.find(x => x.watching);
                        if (!groupState) {
                            console.warn("Missing watching state!")
                        }
                    } else if (group.gap < 0) {
                        groupState = group.athletes.at(-1);
                    } else (
                        groupState = group.athletes[0]
                    );
                    groupState.state.groupProportion = proportion;
                    groupState.state.isGroup = true;
                    groupState.state.groupSize = group.athletes.length;
                    //groupState.state.groupSpeed = group.speed;
                    //groupState.state.groupPower = group.power;
                    //groupState.state.groupWeight = group.weight;
                    //groupState.state.groupGapEst = group.isGapEst;
                    groupState.state.groupTS = ts;
                    groupState.state.athleteId = group.watching ? groupState.state.athleteId : group.id || groupState.state.athleteId;
                    states.push(groupState.state);
                };
                elProfile.groups = groups;
                elProfile.groupTS = ts;
                //console.log("states", states)
                if (states.length > 0) {
                    elProfile.renderAthleteStates(states);
                }
                //debugger
            });
        }
    }
    
    Common.settingsStore.addEventListener('set', async ev => {
        if (!ev.data.remote) {
            return;
        }
        await 0;  // prevent storage handler timing violations
        const {key, value} = ev.data;
        //console.log("changed setting", key, value)
        const props = [
            'pinSize',
            'pinColor',
            'pinColorTeamMember',
            'pinColorMarked',
            'pinColorFollowing',
            'colorPinsByCat',
            'showNextSegment',
            'showMyPin',
            'setAthleteSegmentData',
            'forwardDistance',
            'behindDistance',
            'showTeamMembers',
            'showMarkedRiders',
            'showFollowing',
            'showAllRiders',
            'showRobopacers',
            'showLeaderSweep',
            'zoomNextSegmentApproach',
            'zoomFinalKm',
            'zoomSlider',
            'pinName',
            'useCustomPin',
            'customPin',
            'aheadLineType',
            'aheadLineColor',
            'debugXcoord',
            'debugXcoordDistance',
            'debugPinPlacement',
            'debugPinRoad',
            'debugPinRP',
            'debugPinDistance',
            'showNextPowerup',
            'zoomRemainingRoute',
            'showCurrentAltitude',
            'showRouteMaxElevation',
            'showRobopacersGap',
            'showNextSegmentFinish',
            'teamMemberFilter',
            'showEmphasisRiders',
            'showDistanceGap',
            'showTimeGap',
            'emphasisOpacity',
            'teamMemberFilter',
            'disablePinTilt',
            'setAthleteSegmentData',
            'showSegmentStart',
            'showSegmentFinish',
            'showNextSegment',
            'showNextPowerup',
            'profileZoom',
            'zoomRemainingRoute',
            'forwardDistance',
            'behindDistance',
            'zoomNextSegment',
            'zoomSegmentOnlyWithinApproach',
            'zoomNextSegmentApproach',
            'zoomFinalKm',
            'showLineAhead',
            'distanceAhead',
            'fontScale',
            'showXaxis',
            'xAxisIncrements',
            'lineSize',
            'lineTextColor',
            'singleLapView',
            'fastUpdates',
            'customTheme',
            'showPinPowerups',
            'pinPuSize',
            'estimateTimeToNext',
            'yAxisMin'
        ]
        const propsSetRoute = [                
            'yAxisMinXXX'
        ]
        if (['solidBackground', 'backgroundColor', 'backgroundAlpha'].includes(key)) {
            Common.setBackground(settings);
        } else if (key === 'profileHeight') {
            if (elProfile) {
                elProfile.el.style.setProperty('--profile-height', value / 100);
                elProfile.chart.resize();
            }
        } else if (['profileOverlay', 'fields', 'routeProfile', 'showGroups'].includes(key)) {
            window.location.reload();
        } else if (key === 'dataTransparency') {
            changeFontScale();
        } else if (key === 'pinName') {
            elProfile.pinPathData = zen.pins.find(x => x.name == value).path;
        } else if (['showXaxis', 'xAxisIncrements'].includes(key)) {
            elProfile[key] = value;
            elProfile.setXAxis();
        } else if (key === 'yAxisMin') {
            elProfile[key] = value;
            elProfile.setYAxisMinimum();
            elProfile.setYAxis();
        } else if (key === 'gradientOpacity') {
            elProfile[key] = value;
            elProfile.setOpacity(value);
            elProfile.updateColorStops();
            
        } else if (['lineLength', 
                    'lineColor', 
                    'textColor', 
                    'maxLineColor', 
                    'maxLineType', 
                    'lineType', 
                    'lineTypeFinish', 
                    'lineSize',
                    'showElevationMaxLine',
                    'showSegmentStart',
                    'showSegmentFinish',
                    'showPowerupArches',
                    'segmentNamePosition',
                    'segmentTextDirection',
                    'longSegmentNames',
                    'showLapMarker'
                ].includes(key)) {
            if (key === 'lineTypeFinish' && value.includes("[")) {
                const arrValue = JSON.parse("[" + value + "]")[0];
                elProfile[key] = arrValue;                
            } else {
                elProfile[key] = value;
            }
            elProfile.updateMarklines();
            
        } else if (['fontScale'].includes(key)) {
            
            //elProfile.setRoute(elProfile.routeId);
            changeFontScale();
            elProfile.setXAxis();
            elProfile.updateMarklines();            
            //elProfile.setFontScale();
        } else if (['colorScheme', 'segmentShading', 'segmentShadingColor', 'customTheme', 'shadingThickness'].includes(key)) {
            elProfile[key] = value;
            elProfile.updateColorStops();
            elProfile.updateSegmentShading();
        } else if (['emphasisRiders', 'showEmphasisRiders'].includes(key)) {
            elProfile[key] = value;
            if (settings.emphasisRiders != "") (
                elProfile.splitEmphasisRiders(settings.emphasisRiders)
            )
        } else if (key === 'zoomOnMouseWheel') {
            elProfile[key] = value;
            elProfile.setZoomMouseWheel();
        } else if (key === 'zoomClickAndDrag') {
            elProfile[key] = value;
            elProfile.setZoomClickAndDrag();
        }
        props.forEach(prop => {
            if (key === prop) {
                elProfile[prop] = value;
            };
        })
        propsSetRoute.forEach(prop => {
            if (key === prop) {
                if (key === 'lineTypeFinish' && value.includes("[")) {
                    const arrValue = JSON.parse("[" + value + "]")[0];
                    elProfile[prop] = arrValue;
                    elProfile.setRoute(elProfile.routeId);
                } else {
                    elProfile[prop] = value;
                    elProfile.setRoute(elProfile.routeId);
                }
            }
        })
    });
}


export async function settingsMain() {
    Common.initInteractionListeners();
    (await Common.initSettingsForm('form'))();
}
