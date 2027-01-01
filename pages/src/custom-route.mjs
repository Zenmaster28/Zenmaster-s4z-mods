import * as common from '/pages/src/common.mjs';
import * as map from './map.mjs';
import * as elevation from './elevation-segments.mjs';
import * as data from '/shared/sauce/data.mjs';
import * as zen from './segments-xCoord.mjs';
import * as curves from '/shared/curves.mjs';

const doc = document.documentElement;

common.settingsStore.setDefault({
    // v0.13.0...
    avoidRepackRush: true,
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
    autoCenter: true,
    // v1.1+
    disableChat: false,
    showMap: true,
    showAllArches: true,
    showSegmentFinish: true,
    showSegmentStart: true,
    fontScale: 1,
    minSegmentLength: 100,
    showFunFacts: true,
    maxHops: 6,
    maxDistance: 15000,
    maxOptions: 5
});

const routesDb = await zen.openCustomRoutesDB();
let settings = common.settingsStore.get();
const url = new URL(location);
const courseSelect = document.querySelector('#titlebar select[name="course"]');
const customRouteSelect = document.getElementById("customRouteSelect");
let courseCustomRoutes;
const penSelect = document.querySelector('#titlebar select[name="startPen"]');
const distanceSelect = document.getElementById("customDistance");
const elevationSelect = document.getElementById("customElevation");
const infoPanel = document.getElementById('infoPanel');
const routeSetup = document.getElementById('routeSetup');
const routeSetupInfo = document.getElementById('routeSetupInfo');
const routeSetupRoutes = document.getElementById('routeSetupRoutes');
const routeSetupContent = document.getElementById('routeSetupContent');
const routeSetupClose = document.getElementById('routeSetupClose');
const funFactsDiv = document.getElementById("funFacts");
const customRouteStepsDiv = document.getElementById("customRouteSteps");
const cueSheetDiv = document.getElementById("cueSheet");
const navigateButtonDiv = document.getElementById("navigateButtonDiv");
let courseSegments;
document.addEventListener("click", () => {
    const navMenu = document.getElementById("navigateMenu");
    navMenu.classList.add("hidden");
})
const radios = document.querySelectorAll('input[type="radio"][name="wayPointOrCuesheet"');
function toggleWaypointCuesheet() {
    const waypointOrCuesheet = document.querySelector(`input[name="wayPointOrCuesheet"]:checked`);
    if (waypointOrCuesheet.value === "cuesheet") {
        customRouteStepsDiv.style.display = "none";
        cueSheetDiv.style.display = "block";
    } else {
        customRouteStepsDiv.style.display = "";
        cueSheetDiv.style.display = "none";
    }
}
if (radios) {
    radios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) {
                toggleWaypointCuesheet();
            }
        })
    })
}
if (routeSetupClose) {
    routeSetupClose.addEventListener('click', (e) => {
    if (e.target === routeSetupClose) {
        common.unsubscribe('athlete/self', updateRouteData);
        const routeSetupStatus = document.getElementById('routeSetupStatus');
        if (routeSetupStatus) {
            routeSetupStatus.innerHTML = "";
        }
        routeSetupContent.innerHTML = "";
        routeSetup.classList.add('hidden');
    }
    });
};
const clearButton = document.getElementById('clearButton');
if (clearButton) {
    clearButton.addEventListener("click", (e) => {
        if (e.target == clearButton) {
            common.rpc.updateAthleteData('self', {'zenCustomRoute': {}});
        }
    });
}
const saveButton = document.getElementById('saveButton');
if (saveButton) {
    saveButton.addEventListener("click", async (e) => {
        const dialog = document.getElementById('saveDialog');
        const saveNameInput = document.getElementById("saveName");
        saveNameInput.value = "";
        saveNameInput.defaultValue = "";
        dialog.addEventListener("close", async () => {
            if (dialog.returnValue == "ok") {
                const routeName = document.getElementById("saveName").value;
                if (routeName == null) {
                    return;
                };
                if (routeName.trim() == "") {
                    alert("Route name cannot be blank");
                    return;
                };
                const routeToSave = {
                    "name": routeName,
                    "distance": routeData.distances.at(-1),
                    "elevation": zen.calcElevationGain(routeData.elevations),
                    "manifest": routeData.manifest,
                    "courseId": routeData.courseId,
                    "spawnPoint": startingSpawnPoint
                };
                await zen.storecustomRoute(routesDb, routeToSave);
                customRouteSelect.replaceChildren();
                const savedCustomRoutes = await zen.getCustomRoutes(routesDb);
                courseCustomRoutes = savedCustomRoutes.filter(x => x.courseId == courseId);
                customRouteSelect.insertAdjacentHTML('beforeend', "<option value='-1'>Saved routes</option>");
                for (let route of courseCustomRoutes) {                    
                    customRouteSelect.insertAdjacentHTML('beforeend', `
                        <option value="${route.name}" ${routeName == route.name ? 'selected' : ''}>${route.name}</option>`)
                };
                for (const x of worldList) {        
                    courseSelect.insertAdjacentHTML('beforeend', `
                        <option ${x.courseId === courseId ? 'selected' : ''}
                                value="${x.courseId}">${common.stripHTML(x.name)}</option>`);        
                };
                const saveToJson = document.getElementById('saveToFile').checked;
                if (saveToJson) {
                    const jsonResults = JSON.stringify(routeToSave, null, 2);
                    const resultsBlob = new Blob([jsonResults], { type: "application/json" });
                    const url = URL.createObjectURL(resultsBlob);
                    const a = document.createElement("a");
                    a.href = url;
                    const currentWorldName = courseSelect.options[courseSelect.selectedIndex].textContent;
                    const suggestedFileName = `${routeName}-${currentWorldName}.json`;
                    a.download = suggestedFileName;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                }
            } else {
                //debugger
            };            
        })
        dialog.showModal();
        
        
    });
};
const openButton = document.getElementById("openButton");
if (openButton) {
    let jsonFile;
    openButton.addEventListener("click", () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "application/json,.json";
        input.addEventListener("change", () => {
            const file = input.files[0];
            if (!file) {
                return;
            };
            const reader = new FileReader();
            reader.onload = async () => {
                try {
                    //debugger
                    const json = JSON.parse(reader.result);
                    jsonFile = json;
                    await loadRouteJson(jsonFile);
                } catch (err) {
                    console.warn("Invalid JSON file");
                }
            };
            reader.onerror = () => {
                console.warn("Failed to read file")
            };
            reader.readAsText(file);
        });
        input.click();
    });
}
const importExport = document.getElementById("importExport");
const importExportInfo = document.getElementById("importExportInfo");
const importExportButton = document.getElementById("importExportButton");
if (importExportButton) {
    importExportButton.addEventListener("click", (e) => {
        importExport.classList.remove('hidden'); 
    })
}
const importExportText = document.getElementById("importExportText");
const importExportClose = document.getElementById("importExportClose");
if (importExportClose) {
    importExportClose.addEventListener('click', (e) => {
    if (e.target === importExportClose) {        
        importExportText.value = "";
        importExport.classList.add('hidden');
    }
    });
};
const importRouteButton = document.getElementById("importRouteButton");
if (importRouteButton) {
    importRouteButton.addEventListener("click", async (e) => {
        if (e.target == importRouteButton) {
            const worldList = await common.getWorldList();
            const worldMeta = worldList.find(x => x.courseId == courseId);            
            const worldId = worldMeta.worldId;
            const worldIntersections = await fetch(`data/worlds/${worldId}/roadIntersections.json`).then(response => response.json());
            const intersections = zen.fixBadIntersections(worldIntersections);
            //const courseRoads = await common.getRoads(courseId);
            //const allCyclingRoads = courseRoads.filter(x => x.sports.includes("cycling"));
            /*
            const singleIntersectionRoads = intersections.filter(road => road.intersections?.length <= 2 && road.intersections?.every(int => int.forward?.length <= 1 && int.reverse?.length <= 1))
            console.log("singleIntersectionRoads", singleIntersectionRoads);
            */
            /*
            let t = Date.now()
            for (let road of allCyclingRoads) {
                const thisRoadIntersections = intersections.find(x => x.id == road.id);
                if (thisRoadIntersections) {
                    thisRoadIntersections.intersections?.sort((a,b) => a.m_roadTime1 - b.m_roadTime2);
                    road.intersections = thisRoadIntersections.intersections || [];
                } else {
                    road.intersections = [];
                }
                road.roadIsPaddock = thisRoadIntersections.roadIsPaddock || false;
                const singleIntersection = singleIntersectionRoads.find(x => x.id == road.id);
                road.singleIntersection = singleIntersection ? true : false;
                road.points = zen.getRoadPoints(road);
            }
            */
            //console.log("allCyclingRoads", allCyclingRoads)
            //const routeableRoads = courseRoads.filter(x => !x.singleIntersection)
            /*
            const routeableRoads = allCyclingRoads.filter(x => {                
                const roadIntersections = intersections.find(int => int.id == x.id);
                if (courseId == 8) {
                    if (roadIntersections.id == 249 || roadIntersections.id == 250) { //incorrectly marked roads as paddocks
                        return true;
                    }
                }
                if (roadIntersections?.roadIsPaddock) {
                    return false;
                } else {
                    return true;
                }
            });
            /*
            const mappableRoads = routeableRoads.filter(x => {
                const singleRoad = singleIntersectionRoads.find(road => road.id == x.id);
                if (singleRoad) {
                    return false;
                } else {
                    return true;
                }
            });
            mappableRoads.sort((a,b) => a.id - b.id);
            */
            //debugger
            
            //console.log("mappableRoads", mappableRoads)
            const csvText = importExportText.value;
            const csvData = zen.importSauceCSV(csvText);
            const csvKms = zen.getKmPts(csvData);
            console.log("csvKms", csvKms)
            const rdPts = [];
            for (let pt of csvKms) {
                const rpData = zen.pointToRoad(pt, worldMeta, courseRoads);
                //const rpData = zen.pointToRoad(pt, worldMeta, mappableRoads);
                if (rpData) {
                    rdPts.push(rpData);
                }
            }
            console.log("rdPts", rdPts)
            //debugger
            const manifestPts = zen.summarizeRdPts(rdPts, courseId, courseRoads, true);
            console.log("manifestPts", manifestPts)
            //const customManifest = await zen.buildCustomManifest(manifestPts, intersections, courseRoads, courseId);
            const customManifest = zen.buildCustomManifestv2(manifestPts, courseRoads, courseId);
            customManifest.manifest = zen.mergeManifest(customManifest.manifest);
            //routeData = await zen.buildRouteData(manifestPts, courseId);
            routeData = zen.buildRouteData(customManifest, courseId, courseRoads, worldMeta);
            elProfile.sectionRouteData = routeData;
            elProfile.routeId = 999999999;
            //await elProfile.setPath();
            
            await elProfile.setRoute(999999999);
            let path;
            path = routeData.curvePath;
            
            _routeHighlights.push(
                zwiftMap.addHighlightPath(path, `route-3-section`, {width: 0.5, color: 'red'}),
            );
            importExportText.value = "";
            importExport.classList.add('hidden');
            //debugger
        }
    });
}
if (elevationSelect) {
    elevationSelect.value = null;
}
let customRouteSteps = [];
let startPen;
let routeData;

let worldList;
let routesList;
let zwiftMap;
let spawnPointArrow;
let elProfile;
let courseId = Number(url.searchParams.get('course')) || 6;
let courseRoads;
let courseSpawnPoints = [];
let startingSpawnPoint;
let worldMeta;
let allCustomRouteIntersections;
let penList;
let intersections;
let badIntersections = [1190003]
let avoidRepackRush = settings.avoidRepackRush !== false;
let alternateRouteChosen = false;
function qualityScale(raw) {
    raw = raw || 1;
    const min = 0.2;
    return Math.min(2, (raw / 100) * (1 - min) + min);
}


function getSetting(key, def) {
    const v = settings[key];
    return v === undefined ? def : v;
}


function createZwiftMap() {
    const opacity = 1 - 1 / (100 / (settings.transparency || 0));
    const autoCenter = false;
    const zm = new map.SauceZwiftMap({
        el: document.querySelector('.map'),
        worldList,
        zoom: settings.zoom,
        autoHeading: autoCenter && getSetting('autoHeading', true),
        autoCenter,
        style: settings.mapStyle,
        opacity,
        tiltShift: settings.tiltShift && ((settings.tiltShiftAmount || 0) / 100),
        sparkle: settings.sparkle,
        quality: qualityScale(settings.quality || 80),
        verticalOffset: settings.verticalOffset / 100,
        fpsLimit: settings.fpsLimit || 30,
        zoomPriorityTilt: getSetting('zoomPriorityTilt', true),
        preferRoute: settings.routeProfile !== false,
        zoomCenter: settings.zoomCenter || false,
        overrideDistance: settings.overrideDistance || 0,
        overrideLaps: settings.overrideLaps || 0
    });
    const autoCenterBtn = document.querySelector('.map-controls .button.toggle-auto-center');
    const autoHeadingBtn = document.querySelector('.map-controls .button.toggle-auto-heading');

    function autoCenterHandler(en) {
        if (en) {
            zm.setDragOffset([0, 0]);
        }
        zm.setAutoCenter(en);
        zm.setAutoHeading(!en ? false : !!settings.autoHeading);
        autoCenterBtn.classList.toggle('primary', !!en);
        autoCenterBtn.classList.remove('outline');
        autoHeadingBtn.classList.toggle('disabled', !en);
        settings.autoCenter = en;
        common.settingsStore.set(null, settings);
    }

    function autoHeadingHandler(en) {
        zm.setAutoHeading(en);
        if (en) {
            zm.setHeadingOffset(0);
        }
        autoHeadingBtn.classList.remove('outline');
        autoHeadingBtn.classList.toggle('primary', !!en);
        settings.autoHeading = en;
        common.settingsStore.set(null, settings);
    }    
    zm.addEventListener('drag', ev => {
        if (ev.drag) {
            const dragging = !!(ev.drag && (ev.drag[0] || ev.drag[1]));
            if (dragging && settings.autoCenter !== false) {
                //autoCenterBtn.classList.remove('primary');
                //autoCenterBtn.classList.add('outline');
            }
        } else if (ev.heading) {
            //if (autoHeadingBtn.classList.contains('primary')) {
            //    autoHeadingBtn.classList.remove('primary');
            //    autoHeadingBtn.classList.add('outline');
            //}
        }
    });

    return zm;
}

function changeFontScale() {
    const doc = document.documentElement;
    doc.style.setProperty('--font-scale', common.settingsStore.get('fontScale') || 1);  
}

function createElevationProfile() {
    const el = document.querySelector('.elevation-profile');
    if (settings.profileHeight) {
        el.style.setProperty('--profile-height', settings.profileHeight / 100);
    }
    const preferRoute = settings.routeProfile !== false;
    const showMaxLine = settings.showElevationMaxLine !== false;
    const showLapMarker = settings.showLapMarker !== false;
    const showSegmentStart = settings.showSegmentStart !== false;   
    const showLoopSegments = settings.showLoopSegments !== false; 
    const pinSize = settings.pinSize ? settings.pinSize : 1;
    const lineType = settings.lineType ? settings.lineType : "solid";
    const lineTypeFinish = settings.lineTypeFinish ? settings.lineTypeFinish : "[5, 10]";
    const lineSize = settings.lineSize ? settings.lineSize : 1.0;
    const pinColor = settings.pinColor ? settings.pinColor : "#ff430e";
    const showSegmentFinish = settings.showSegmentFinish !== false;    
    typeof(settings.showAllArches) == "undefined" ? common.settingsStore.set("showAllArches", false) : null;
    const showAllArches = settings.showAllArches;
    const minSegmentLength = settings.minSegmentLength ? settings.minSegmentLength : 500;
    const showNextSegment = settings.showNextSegment !== false;    
    const setAthleteSegmentData = settings.setAthleteSegmentData !== false;
    typeof(settings.showCompletedLaps) == "undefined" ? common.settingsStore.set("showCompletedLaps", true) : null;
    const showCompletedLaps = settings.showCompletedLaps;  
    typeof(settings.overrideDistance) == "undefined" ? common.settingsStore.set("overrideDistance", 0) : null 
    const overrideDistance = settings.overrideDistance;
    typeof(settings.overrideLaps) == "undefined" ? common.settingsStore.set("overrideLaps", 0) : null;
    const overrideLaps = settings.overrideLaps;    
    typeof(settings.yAxisMin) == "undefined" ? common.settingsStore.set("yAxisMin", 200) : null;
    const yAxisMin = settings.yAxisMin;
    typeof(settings.singleLapView) == "undefined" ? common.settingsStore.set("singleLapView", false) : null;
    const singleLapView = settings.singleLapView !== false;
    typeof(settings.profileZoom) == "undefined" ? common.settingsStore.set("profileZoom", false) : null;
    const profileZoom = settings.profileZoom;
    typeof(settings.zoomNextSegment) == "undefined" ? common.settingsStore.set("zoomNextSegment", false) : null;
    const zoomNextSegment = settings.zoomNextSegment;
    typeof(settings.zoomNextSegmentApproach) == "undefined" ? common.settingsStore.set("zoomNextSegmentApproach", 100) : null;
    const zoomNextSegmentApproach = settings.zoomNextSegmentApproach;
    typeof(settings.zoomFinalKm) == "undefined" ? common.settingsStore.set("zoomFinalKm", false) : null;
    const zoomFinalKm = settings.zoomFinalKm;
    typeof(settings.zoomSlider) == "undefined" ? common.settingsStore.set("zoomSlider", false) : null;
    const zoomSlider = settings.zoomSlider;
    typeof(settings.forwardDistance) == "undefined" ? common.settingsStore.set("forwardDistance", 5000) : null;
    const forwardDistance = settings.forwardDistance;
    typeof(settings.showMyPin) == "undefined" ? common.settingsStore.set("showMyPin", true) : null;
    const showMyPin = settings.showMyPin;
    typeof(settings.showTeamMembers) == "undefined" ? common.settingsStore.set("showTeamMembers", false) : null;
    const showTeamMembers =  settings.showTeamMembers;
    typeof(settings.showMarkedRiders) == "undefined" ? common.settingsStore.set("showMarkedRiders", false) : null;
    const showMarkedRiders = settings.showMarkedRiders;
    typeof(settings.showAllRiders) == "undefined" ? common.settingsStore.set("showAllRiders", true) : null;
    const showAllRiders = settings.showAllRiders;
    typeof(settings.showRobopacers) == "undefined" ? common.settingsStore.set("showRobopacers", false) : null;
    const showRobopacers = settings.showRobopacers;
    typeof(settings.showLeaderSweep) == "undefined" ? common.settingsStore.set("showLeaderSweep", false) : null;
    const showLeaderSweep = settings.showLeaderSweep;
    typeof(settings.pinColorMarked) == "undefined" ? common.settingsStore.set("pinColorMarked", "#9cb7ec") : null;
    const pinColorMarked = settings.pinColorMarked;typeof(settings.colorScheme) == "undefined" ? common.settingsStore.set("colorScheme", "sauce") : null
    const colorScheme = settings.colorScheme;typeof(settings.lineTextColor) == "undefined" ? common.settingsStore.set("lineTextColor", "#ffffff") : null;
    const lineTextColor = settings.lineTextColor;
    typeof(settings.gradientOpacity) == "undefined" ? common.settingsStore.set("gradientOpacity", 0.7) : null;
    const gradientOpacity = settings.gradientOpacity;
    typeof(settings.pinName) == "undefined" ? common.settingsStore.set("pinName", "Default") : null;
    const pinName = settings.pinName;
    typeof(settings.useCustomPin) == "undefined" ? common.settingsStore.set("useCustomPin", false) : null;
    const useCustomPin = settings.useCustomPin;
    typeof(settings.customPin) == "undefined" ? common.settingsStore.set("customPin", "") : null;
    const customPin = settings.customPin;
    typeof(settings.showGroups) == "undefined" ? common.settingsStore.set("showGroups", false) : null;
    const showGroups = settings.showGroups;
    typeof(settings.showLineAhead) == "undefined" ? common.settingsStore.set("showLineAhead", false) : null;
    const showLineAhead = settings.showLineAhead;
    typeof(settings.distanceAhead) == "undefined" ? common.settingsStore.set("distanceAhead", 1000) : null;
    const distanceAhead = settings.distanceAhead;
    typeof(settings.aheadLineColor) == "undefined" ? common.settingsStore.set("aheadLineColor", "#ff8000") : null;
    const aheadLineColor = settings.aheadLineColor;
    typeof(settings.aheadLineType) == "undefined" ? common.settingsStore.set("aheadLineType", 'solid') : null;
    const aheadLineType = settings.aheadLineType;
    typeof(settings.showNextPowerup) == "undefined" ? common.settingsStore.set("showNextPowerup", false) : null;
    const showNextPowerup = settings.showNextPowerup;
    typeof(settings.disablePenRouting) == "undefined" ? common.settingsStore.set("disablePenRouting", false) : null;
    const disablePenRouting = settings.disablePenRouting;
    typeof(settings.zoomRemainingRoute) == "undefined" ? common.settingsStore.set("zoomRemainingRoute", false) : null;
    const zoomRemainingRoute = settings.zoomRemainingRoute;
    typeof(settings.dataTransparency) == "undefined" ? common.settingsStore.set("dataTransparency", 0.8) : null;
    typeof(settings.showCurrentAltitude) == "undefined" ? common.settingsStore.set("showCurrentAltitude", false) : null;
    const showCurrentAltitude = settings.showCurrentAltitude;
    typeof(settings.showRouteMaxElevation) == "undefined" ? common.settingsStore.set("showRouteMaxElevation", false) : null;
    const showRouteMaxElevation = settings.showRouteMaxElevation;
    typeof(settings.showXaxis) == "undefined" ? common.settingsStore.set("showXaxis", false) : null;
    const showXaxis = settings.showXaxis;
    typeof(settings.xAxisIncrements) == "undefined" ? common.settingsStore.set("xAxisIncrements", 0) : null;
    const xAxisIncrements = settings.xAxisIncrements
    typeof(settings.xAxisInverse) == "undefined" ? common.settingsStore.set("xAxisInverse", false) : null;
    const xAxisInverse = settings.xAxisInverse
    typeof(settings.showNextSegmentFinish) == "undefined" ? common.settingsStore.set("showNextSegmentFinish", false) : null;
    const showNextSegmentFinish = settings.showNextSegmentFinish
    typeof(settings.invertSegmentText) == "undefined" ? common.settingsStore.set("invertSegmentText", "false") : null;
    const invertSegmentText = settings.invertSegmentText;
    typeof(settings.invertSegmentBool) == "undefined" ? common.settingsStore.set("invertSegmentBool", false) : null;
    const invertSegmentBool = settings.invertSegmentBool;
    const behindDistance = 100;
    const showRobopacersGap = false;
    const zoomSegmentOnlyWithinApproach = false;
    return new elevation.SauceElevationProfile({el, worldList, preferRoute, showMaxLine, showLapMarker, showSegmentStart, showLoopSegments, pinSize, lineType, lineTypeFinish, lineSize, pinColor, showSegmentFinish, minSegmentLength, showNextSegment, showNextSegmentFinish, showMyPin, setAthleteSegmentData, showCompletedLaps, overrideDistance, overrideLaps, yAxisMin, singleLapView, profileZoom, forwardDistance, behindDistance, showTeamMembers, showMarkedRiders, pinColorMarked, showAllRiders, colorScheme, lineTextColor, showRobopacers, showRobopacersGap, showLeaderSweep, gradientOpacity, zoomNextSegment, zoomNextSegmentApproach, zoomFinalKm, zoomSlider, pinName, useCustomPin, customPin, zoomSegmentOnlyWithinApproach, showAllArches, showGroups, showLineAhead, distanceAhead, aheadLineColor, aheadLineType, showNextPowerup, disablePenRouting, zoomRemainingRoute, showCurrentAltitude, showRouteMaxElevation, showXaxis, xAxisIncrements, xAxisInverse, invertSegmentBool});
    
}

function centerMap(positions, options) {
    const xMin = data.min(positions.map(x => x[0]));
    const yMin = data.min(positions.map(x => x[1]));
    const xMax = data.max(positions.map(x => x[0]));
    const yMax = data.max(positions.map(x => x[1]));
    zwiftMap.setDragOffset([0, 0]);
    zwiftMap.setBounds([xMin, yMax], [xMax, yMin], options);
}


const _routeHighlights = [];
async function getPath(nextTarget) {
    let startPoint;
    if (!customRouteSteps.manifest) {
        customRouteSteps.manifest = [];
        customRouteSteps.distances = [];
        startPoint = {
            roadId: startingSpawnPoint.roadId,
            reverse: startingSpawnPoint.reverse,
            rp: startingSpawnPoint.start
        }
    } else {
        const lastManifest = customRouteSteps.manifest.at(-1);
        const lastManifestEntry = lastManifest.at(-1);
        startPoint = {
            roadId: lastManifestEntry.roadId,
            reverse: lastManifestEntry.reverse,
            rp: lastManifestEntry.reverse ? lastManifestEntry.start : lastManifestEntry.end
        }
    }
    const options = {
        maxHops: settings.maxHops || 6,
        maxDistance: settings.maxDistance || 15000,        
    }
    let paths = zen.findPathFromAtoBv7(startPoint, nextTarget, courseRoads, courseId, options);
    let shortestPath = paths.allPaths[0];
    const maxOptions = settings.maxOptions || 5;
    const pathOptions = paths.allPaths.slice(0,maxOptions);
    let stats = paths.stats;
    //console.log("stats", stats)
    if (settings.showFunFacts) {
        let funFactsContent = `Fun Facts:<br>`
        funFactsContent += `Possible paths found: ${stats.allPaths}<br>
                            Shortest: ${parseInt(stats.shortestDistance)}m<br>
                            Elapsed time finding a path: ${stats.timeSpentFindingPaths}ms<br>
                            Abandoned paths:<br>
                            - Too long: ${stats.exceedMaxLength}<br>
                            - Longer than shortest path so far: ${stats.pathsTooLong} <br>
                            - Too many hops: ${stats.tooManyHops}<br>
                            - going in a circle: ${stats.repeatIntersections}<br>
        `
        funFactsDiv.innerHTML = funFactsContent;
    } else {
        funFactsDiv.innerHTML = "";
    }
    if (shortestPath) {
        customRouteSteps.manifest.push(shortestPath.manifest);
        customRouteSteps.distances.push(shortestPath.distance);
        await applyRoutev4(pathOptions);
    } else {
        if (customRouteSteps.manifest.length == 0) {
            delete customRouteSteps.manifest;
        }
        console.log("No route found")
        alert(`Unable to find a path to that point.  It could be too far away or an unreachable road.`)
    }
};
function buildCueSheet(routeManifest) {
    allCustomRouteIntersections = zen.getManifestIntersections(routeManifest.manifest, courseId, courseRoads);
    console.log("allCustomRouteIntersections", allCustomRouteIntersections);
    const cueSheetUl = zen.generateCueSheet(allCustomRouteIntersections);        
    cueSheetDiv.innerHTML = cueSheetUl;
    const cueSheetList = document.querySelector("#cueSheetUl");
    if (cueSheetList) {
        cueSheetList.addEventListener("mouseover", (e) => {
            const allMarkers = document.querySelectorAll('.intersectionMarker')
            for (let marker of allMarkers) {                    
                marker.remove();
            }
            const li = e.target.closest("li");
            if (!li) {
                return;
            };
            const markerId = li.dataset.markerId;
            const roadId = li.dataset.roadId;
            const reverse = li.dataset.reverse === "true";
            const thisIntersection = courseRoads[roadId].intersections.find(x => x.m_markerId == markerId);
            const intersectionExitRp = reverse ? thisIntersection.m_roadTime1 : thisIntersection.m_roadTime2;
            const exitPt = courseRoads[roadId].curvePath.pointAtRoadPercent(intersectionExitRp);
            zwiftMap.addPoint([exitPt[0],exitPt[1]], "intersectionMarker");
        });
        cueSheetList.addEventListener("mouseleave", (e) => {
            const allMarkers = document.querySelectorAll('.intersectionMarker')
            for (let marker of allMarkers) {                    
                marker.remove();
            }
        });
    };
}
async function applyRoutev4(pathOptions) {
    history.replaceState({}, '', url);
    while (_routeHighlights.length) {
        _routeHighlights.pop().elements.forEach(x => x.remove());
    }
    if (customRouteSteps?.manifest?.length > 0) {
        const routeManifest = {
            manifest: []
        };
        for (let manifestStep of customRouteSteps.manifest) {
            for (let m of manifestStep) {
                routeManifest.manifest.push(m);
            }
        }
        routeData = await zen.buildRouteData(routeManifest, courseId, courseRoads, worldMeta);
        const routeElevation = zen.calcElevationGain(routeData.elevations)
        distanceSelect.value = parseInt(routeData.distances.at(-1));
        elevationSelect.value = parseInt(routeElevation)
        elProfile.sectionRouteData = routeData;
        elProfile.routeId = 999999999;
        
        await elProfile.setRoute(999999999);
        let path;
        path = routeData.curvePath;
        
        _routeHighlights.push(
            zwiftMap.addHighlightPath(path, `route-3-section`, {width: 0.5, color: 'red'}),
        );
        let stepOptions = "<table id='stepOptionsTable'>";
        if (customRouteSteps.distances) {
            if (pathOptions) {
                for (let i = 0; i < pathOptions.length; i++) {
                    const path = pathOptions[i];
                    const pathDistance = path.distance >= 1000 ? `${parseFloat(path.distance / 1000).toFixed(1)}km` : `${parseInt(path.distance)}m`;
                    const selected = i == 0 ? " selected" : "";
                    stepOptions += `<tr class="option${selected}"><td> - Option ${i + 1}</td><td>${pathDistance}</td><td>${i}</td></tr>`;
                }
            }
            stepOptions += `<tr><td class="sep" colspan="2"><hr class="sep-hr"></td></tr>`
            for (let i = customRouteSteps.manifest.length - 1; i >= 0; i--) { 
                const distance = customRouteSteps.distances[i];
                const pathDistance = distance >= 1000 ? `${parseFloat(distance / 1000).toFixed(1)}km` : `${parseInt(distance)}m`;
                stepOptions += `<tr class="wayPoint"><td>Waypoint ${i + 1}</td><td>${pathDistance}</td><td>${i}</td></tr>`;
            }
        
            
            stepOptions += "</table>";
            customRouteStepsDiv.innerHTML = stepOptions;
            const stepOptionsTableRows = document.querySelectorAll("#stepOptionsTable tbody tr")
            stepOptionsTableRows.forEach(row => {
                row.addEventListener("mouseenter", async () => {
                    if (row.className == "option") {
                        const optionIdx = row.cells[2].innerText;
                        const optionManifest = pathOptions[optionIdx];
                        const optionData = await zen.buildRouteData(optionManifest, courseId, courseRoads, worldMeta);
                        _routeHighlights.push(
                            zwiftMap.addHighlightPath(optionData.curvePath, 'tmpOptionHighlight', {width: 0.5, color: 'yellow'})
                        );
                    };
                    if (row.className == "wayPoint") {
                        const wpIdx = row.cells[2].innerText;
                        const wpManifest = {manifest: customRouteSteps.manifest[wpIdx]};
                        const wpData = await zen.buildRouteData(wpManifest, courseId, courseRoads, worldMeta);
                        _routeHighlights.push(
                            zwiftMap.addHighlightPath(wpData.curvePath, 'tmpOptionHighlight', {width: 0.5, color: 'yellow'})
                        );
                    }
                });
                row.addEventListener("mouseleave", () => { 
                    if (!alternateRouteChosen) {
                        while (_routeHighlights.length) {
                            _routeHighlights.pop().elements.forEach(x => x.remove());
                        };
                        _routeHighlights.push(
                            zwiftMap.addHighlightPath(path, `route-3-section`, {width: 0.5, color: 'red'}),
                        );
                    } else {
                        alternateRouteChosen = false;
                    }
                });
                row.addEventListener("click", async () => {
                    if (row.className == "option") {
                        const currentlySelected = document.querySelectorAll("tr.option.selected");
                        currentlySelected.forEach(x => x.classList.remove("selected"));
                        row.classList.add("selected");
                        const optionIdx = row.cells[2].innerText;
                        const optionManifest = pathOptions[optionIdx];
                        customRouteSteps.manifest.pop();
                        customRouteSteps.manifest.push(optionManifest.manifest);
                        routeManifest.manifest.length = 0;
                        for (let manifestStep of customRouteSteps.manifest) {
                            for (let m of manifestStep) {
                                routeManifest.manifest.push(m);
                            }
                        };
                        routeData = await zen.buildRouteData(routeManifest, courseId, courseRoads, worldMeta);
                        const routeElevation = zen.calcElevationGain(routeData.elevations)
                        distanceSelect.value = parseInt(routeData.distances.at(-1));
                        elevationSelect.value = parseInt(routeElevation)
                        elProfile.sectionRouteData = routeData;
                        elProfile.routeId = 999999999;
                        
                        await elProfile.setRoute(999999999);
                        path = routeData.curvePath;
                        while (_routeHighlights.length) {
                            _routeHighlights.pop().elements.forEach(x => x.remove());
                        }
                        _routeHighlights.push(
                            zwiftMap.addHighlightPath(path, `route-3-section`, {width: 0.5, color: 'red'}),
                        );
                        alternateRouteChosen = true;
                        buildCueSheet(routeManifest);
                    };
                });
            });            
        };
        buildCueSheet(routeManifest);
        let exitCustomRouteIntersections = allCustomRouteIntersections.filter(x => x.roadExit);
        console.log("exitCustomRouteIntersections", exitCustomRouteIntersections)
        let customRouteData = await zen.buildRouteData(routeManifest, courseId, courseRoads, worldMeta);
        customRouteData.manifestIntersections = [];
        let i = -1;
        const epsilon = 1e-4;
        for (let m of customRouteData.manifest) {
            let foundInt = false;
            i++;
            for (let int of exitCustomRouteIntersections) {
                if (int.assigned || int.m_roadId != m.roadId || int.reverse != m.reverse) {
                    continue;
                }
                const target = m.reverse ? m.start : m.end;
                const intExit = m.reverse ? int.m_roadTime1 : int.m_roadTime2;
                //if (Math.abs(int.option.exitTime - target) < epsilon) { //should probably be checking roadId and direction too
                if (Math.abs(intExit - target) < epsilon) {
                //if (Math.abs(int.option.exitTime - target) < epsilon) { //should probably be checking roadId and direction too
                    int.assigned = true;
                    int.idx = i;
                    customRouteData.manifestIntersections.push(int);
                    foundInt = true;
                    break;                    
                }
            }
            if (!foundInt) {
                customRouteData.manifestIntersections.push(null)
            }
        };
        const customRouteIntersections = customRouteData.manifestIntersections.filter(x => x != null)
        console.log("customRouteIntersections", customRouteIntersections)
    } else {
        customRouteStepsDiv.innerHTML = "";
    };  
    toggleWaypointCuesheet();  
}

async function applyCourse() {
    if (courseId != null) {
        url.searchParams.set('course', courseId);
    } else {
        url.searchParams.delete('course');
    }
    history.replaceState({}, '', url);
    courseSelect.replaceChildren();
    customRouteSelect.replaceChildren();
    const savedCustomRoutes = await zen.getCustomRoutes(routesDb);
    courseCustomRoutes = savedCustomRoutes.filter(x => x.courseId == courseId);
    customRouteSelect.insertAdjacentHTML('beforeend', "<option value='-1'>Saved routes</option>");
    for (let route of courseCustomRoutes) {
        customRouteSelect.insertAdjacentHTML('beforeend', `
            <option value="${route.name}">${route.name}</option>`)
    };
    for (const x of worldList) {        
        courseSelect.insertAdjacentHTML('beforeend', `
            <option ${x.courseId === courseId ? 'selected' : ''}
                    value="${x.courseId}">${common.stripHTML(x.name)}</option>`);        
    }    
    if (courseId != null) {
        
        await zwiftMap.setCourse(courseId);
        if (elProfile) {
            await elProfile.setCourse(courseId);
        }   
        customRouteSteps = []; 
        
        const allSpawnPoints = document.querySelectorAll('.spawnPoint')
        for (let spawnPoint of allSpawnPoints) {                    
            spawnPoint.remove();
        }
        courseSpawnPoints = await zen.getRouteSpawnAreas(courseId);
        courseRoads = await zen.generateRoadData(courseId);
        courseSegments = await common.rpc.getSegments(courseId);
        courseSegments.sort((a,b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
        let navigateToMenu = `&nbsp;&nbsp;<button id='navigateButton'>Navigate to ▾</button>
                                <ul id='navigateMenu' class='menu hidden'>`;
        for (let segment of courseSegments) {
            navigateToMenu += `<li data-roadid="${segment.roadId}" data-reverse="${segment.reverse}" data-roadfinish="${segment.roadFinish}">${segment.name}</li>`
        };
        navigateToMenu += "</ul>"
        navigateButtonDiv.innerHTML = "";
        navigateButtonDiv.innerHTML += navigateToMenu;
        const navButton = document.getElementById("navigateButton");
        const navMenu = document.getElementById("navigateMenu");
        navButton.addEventListener("click", (e) => {
            e.stopPropagation();
            navMenu.classList.toggle("hidden");
        })
        
        navMenu.addEventListener("click", async (e) => {
            e.stopPropagation();
            const seg = e.target.closest('li');
            if (!seg) {                
                return;
            };            
            const segmentRoadId = parseInt(seg.dataset.roadid);
            const segmentReverse = seg.dataset.reverse === "true";
            const segmentRoadFinish = segmentReverse ? parseFloat(seg.dataset.roadfinish) - 0.0001 : parseFloat(seg.dataset.roadfinish) + 0.0001; //go just barely beyond the segment line
            navMenu.classList.toggle("hidden")
            const nextTarget = {
                roadId: segmentRoadId,
                rp: segmentRoadFinish,
                reverse: segmentReverse
            };
            customRouteSteps.push(nextTarget);
            await getPath(nextTarget);
        });
        
        
        worldMeta = worldList.find(x => x.courseId == courseId);
        console.log("courseSpawnPoints", courseSpawnPoints)
        console.log("courseRoads", courseRoads)
        for (let spawnPoint of courseSpawnPoints) {
            const spArrow = zwiftMap.addPoint([0, 0], 'spawnPoint', spawnPoint.name);
            const spRoad = courseRoads[spawnPoint.roadId];
            let subPath = spRoad.curvePath.subpathAtRoadPercents(Math.min(spawnPoint.start, spawnPoint.end), Math.max(spawnPoint.start,spawnPoint.end));
            const pos = subPath.nodes[parseInt(subPath.nodes.length / 2)]?.end;
            spArrow.toggleHidden(!pos);
            spArrow.setPosition(pos);
        }
        await new Promise(resolve => setTimeout(resolve, 50)); // dumb but it works...
        
        for (let spawnPoint of courseSpawnPoints) {
            const spRoad = courseRoads[spawnPoint.roadId];
            const p1 = spRoad.curvePath.pointAtRoadPercent(Math.min(spawnPoint.start, spawnPoint.end));
            const p2 = spRoad.curvePath.pointAtRoadPercent(Math.max(spawnPoint.start, spawnPoint.end));           
            
            const p1p2Angle = zen.calculateBearing(p1, p2);
            let angle;
            if (spawnPoint.reverse) {
                angle = p1p2Angle.reverse
            } else {
                angle = p1p2Angle.forward
            }
            if (!zwiftMap.rotateCoordinates) {
                angle = angle + 90;
                if (angle < 0) {
                    angle += 360;
                }
            }
            const newSp = document.getElementById(spawnPoint.name);
            newSp.style.transform += ` rotate(${angle}deg)`;
            newSp.addEventListener("click", e => {
                if (customRouteSteps.length > 0) {
                    return;
                }
                const spId = e.currentTarget.id;
                e.currentTarget.classList.add("startSpawnPoint");
                const spawnPoint = courseSpawnPoints.find(x => x.name == spId);
                console.log("clicked spawnPoint", spawnPoint)
                startingSpawnPoint = spawnPoint;
                customRouteSteps = [];
                customRouteSteps.push({
                    roadId: spawnPoint.roadId,
                    roadPercent: spawnPoint.start,
                    forward: spawnPoint.reverse ? false : true
                });
                const allSpawnPoints = document.querySelectorAll('.spawnPoint:not(.startSpawnPoint)')
                for (let spawnPoint of allSpawnPoints) {                    
                    spawnPoint.style.visibility = "hidden"
                }
                setupMap();
                infoPanel.innerHTML = `- Build your route by clicking on roads.<br>
                                        - When the pointer changes to crosshairs and the road is highlighted in green, you have a valid place to click.<br> 
                                        - clicking Undo will go back 1 step (there is no redo)<br>
                                        - clicking Reset will reset to the beginning
                                        `   
                infoPanel.innerHTML += `<hr>When your route is complete, click the Finish button.<br>
                                        <input type=button id="finishButton" value=Finish></button>
                                        `
                document.getElementById("finishButton").addEventListener("click", publishRoute);             
            })
        }
    }    
}
async function publishRoute() {  
    const spawnPointRoutes = startingSpawnPoint.routes; 
    spawnPointRoutes.sort((a,b) => a.distance - b.distance);
    console.log("spawnPointRoutes", spawnPointRoutes);
    routeSetupContent.innerHTML = `<h1>*** Do not close this window unless you want to cancel!! ***</h1>
                                - Start a freeride on one of the routes displayed to the right .<br>
                                - Once Zwift is loaded and on one of the proper routes, this custom route will be applied to Sauce.<br>
                                - Game connection needs to be enabled and connected and you need to have a "Custom Route Chauffeur" window open.<br>
                                - This window will close automatically once the route has been applied. (Clicking the X will prevent it from applying)
                                <hr style="width: 100%;">
                                `
    let routeList = "";
    let i = 1;
    for (let route of spawnPointRoutes) {
        if (i > 5) {
            break;
        }
        routeList += `- ${route.name}<br>`;
        i++;
    }
    //routeSetupContent.innerHTML += routeList;
    routeSetupRoutes.innerHTML = routeList;
    routeSetupContent.innerHTML += `<div id=routeSetupStatus></div>`
    routeSetup.classList.remove('hidden'); 
    common.subscribe('athlete/self', updateRouteData);
}
async function updateRouteData(self) {   

    const spawnPointRoutes = startingSpawnPoint.routes;
    const matchingRoute = spawnPointRoutes.find(x => x.id == self.state.routeId);
    const rp = (self.state.roadTime - 5000) / 1e6;
    const thisRoad = courseRoads[self.state.roadId];
      
    //const low = Math.min(routeData.manifest[0].start, routeData.manifest[0].end);
    const low = startingSpawnPoint.start;
    //const high = Math.max(routeData.manifest[0].start, routeData.manifest[0].end);
    const high = startingSpawnPoint.end;
    let distanceToSp;
    const midSp = (low + high) / 2;
    if (rp < midSp) {
        distanceToSp = thisRoad.curvePath.distanceBetweenRoadPercents(rp, midSp, 4e-2) / 100;  
    } else {
        distanceToSp = thisRoad.curvePath.distanceBetweenRoadPercents(midSp, rp, 4e-2) / 100;  
    }
    const inManifestStart = (self.state.roadId == routeData.manifest[0].roadId && 
                            self.state.reverse == routeData.manifest[0].reverse &&
                            ((rp >= low &&
                            rp <= high) ||
                            distanceToSp < 600 )
    );
    if (matchingRoute && inManifestStart) {
        const result = await common.rpc.updateAthleteData('self', {'zenCustomRoute': {'ts': Date.now(), 'courseId': courseId, 'manifest': routeData.manifest}});
        console.log("publish result", result);
        if (result) {
            common.unsubscribe('athlete/self', updateRouteData);
            const routeSetupStatus = document.getElementById('routeSetupStatus');
            if (routeSetupStatus) {
                routeSetupStatus.innerHTML = "";
            }
            routeSetupContent.innerHTML = "";
            routeSetup.classList.add("hidden");
        }
    } else {
        //debugger
        const routeSetupStatus = document.getElementById('routeSetupStatus');
        routeSetupStatus.innerHTML = "<hr>Currently loaded route is not correct or you have moved too far from the initial spawn point";
        console.log("Not on a proper route.  Should be one of ", spawnPointRoutes)
    }
}

function setupMap() {
    
    const svgPath = document.querySelector('svg.paths');
    const svgPathG = svgPath.querySelector("g")
    const svgPathGClassList = svgPathG.classList
    const svgRotated = svgPathGClassList.contains("rotated-coordinates")
    const useElements = svgPath.querySelectorAll('use');
    
    useElements.forEach((useElement) => {
        const elementRoad = parseInt(useElement.dataset.id);
        const roadData = courseRoads[elementRoad];
        if (!roadData || roadData.roadIsPaddock) {   
            return;
        }
        useElement.addEventListener('click', async (event) => {
            event.stopPropagation();
            if (customRouteSteps.length == 0) {
                return;
            }
            const href = useElement.getAttribute('href') || useElement.getAttribute('xlink:href');
            const pathElement = svgPath.querySelector(href);
            if (pathElement) {                
                const svg = pathElement.closest('svg'); // Find the nearest parent SVG
                if (!svg) {
                    console.error("Path is not within an SVG element");
                    return null;
                }
                const cursorPosition = zen.getCursorCoordinates(svg, event)
                let pointToFind = [cursorPosition.x, cursorPosition.y]
                if (svgRotated) {
                    pointToFind = [cursorPosition.y * -1, cursorPosition.x]
                }
                
                let thisRoad = parseInt(pathElement.id.replace("road-path-",""))
                console.log("Clicked road",thisRoad, "pointToFind", pointToFind);
                let roadData = courseRoads[thisRoad];
                let minDistance = Infinity;
                let nearestPoint;
                let rp;
                for (let point of roadData.points) {                    
                    const distance = curves.vecDist2d(pointToFind, point.point);
                    if (distance < minDistance) {
                        minDistance = distance;
                        nearestPoint = point.point;
                        rp = point.rp;
                    }

                };
                const nextTarget = {
                    roadId: thisRoad,
                    rp: rp
                }
                customRouteSteps.push({
                    roadId: thisRoad,
                    roadPercent: rp
                })
                await getPath(nextTarget);
                
            }
        });
        useElement.classList.add('clickableRoad');
    });
    navigateButtonDiv.style.display = "inline-block";
}

async function resetMap() {
    const id = Number(courseSelect.value);
    courseId = id;
    infoPanel.innerHTML = "";
    distanceSelect.value = "";    
    elevationSelect.value = ""    ;
    elProfile.overrideLaps = 1;
    zwiftMap.overrideLaps = 1;
    elProfile.overrideDistance = 0;
    zwiftMap.overrideDistance = 0;
    customRouteSteps = [];
    const svgPath = document.querySelector('svg.paths');
    const useElements = svgPath.querySelectorAll('use');
    useElements.forEach(el => {
        el.classList.remove('clickableRoad')
        const clone = el.cloneNode(true);
        el.replaceWith(clone);
    });
    while (_routeHighlights.length) {
        _routeHighlights.pop().elements.forEach(x => x.remove());
    }
    await applyCourse();
    await elProfile.clear()
    infoPanel.innerHTML = "To begin, choose a spawn point by clicking on one of the red arrows.<br><br>Note that some have arrows pointing in both directions, be sure to choose the one facing in the direction that you want to start."
    customRouteStepsDiv.innerHTML = "";
    cueSheetDiv.innerHTML = "";
    customRouteSelect.value = "-1"
    funFactsDiv.innerHTML = "";
    navigateButtonDiv.style.display = "none";
};
async function loadCustomRoute() {
    const customRouteName = customRouteSelect.value;
    if (customRouteName == "-1") {
        return;
    };
    const chosenRoute = courseCustomRoutes.find(x => x.name == customRouteName);
    //const allSpawnPoints = document.querySelectorAll('.spawnPoint:not(.startSpawnPoint)')
    const allSpawnPoints = document.querySelectorAll('.spawnPoint')
    for (let spawnPoint of allSpawnPoints) {
        if (spawnPoint.id != chosenRoute.spawnPoint.name) {
            spawnPoint.classList.remove("startSpawnPoint");
            spawnPoint.style.visibility = "hidden";
        } else {
            spawnPoint.classList.add("startSpawnPoint");
            spawnPoint.style.visibility = "";
        };
    };    
    
    const chosenRouteData = await zen.buildRouteData(chosenRoute, courseId, courseRoads, worldMeta);
    customRouteSteps.manifest = [chosenRouteData.manifest];
    applyRoutev4();
    startingSpawnPoint = chosenRouteData.spawnPoint;
    infoPanel.innerHTML = "";
    infoPanel.innerHTML = `<hr>Click the Finish button to publish the route for navigation.<br>
                            <input type=button id="finishButton" value=Finish></button>
                            `
    document.getElementById("finishButton").addEventListener("click", publishRoute); 
};
async function loadRouteJson(jsonFile) {
    if (jsonFile.courseId != courseId) {
        courseSelect.value = jsonFile.courseId;
        await resetMap();
    }
    const allSpawnPoints = document.querySelectorAll('.spawnPoint')
    for (let spawnPoint of allSpawnPoints) { 
        if (spawnPoint.id != jsonFile.spawnPoint.name) {
            spawnPoint.classList.remove("startSpawnPoint");
            spawnPoint.style.visibility = "hidden";
        } else {
            spawnPoint.classList.add("startSpawnPoint");
            spawnPoint.style.visibility = "";
        };
    }; 
    const jsonRouteData = await zen.buildRouteData(jsonFile, courseId, courseRoads, worldMeta);
    console.log(jsonRouteData)
    customRouteSteps.manifest = [jsonRouteData.manifest];
    applyRoutev4();
    startingSpawnPoint = jsonRouteData.spawnPoint;
    infoPanel.innerHTML = "";
    infoPanel.innerHTML = `<hr>Click the Finish button to publish the route for navigation.<br>
                            <input type=button id="finishButton" value=Finish></button>
                            `
    document.getElementById("finishButton").addEventListener("click", publishRoute); 
    customRouteSelect.value = -1;
}
export async function main() {
    common.initInteractionListeners();
    common.setBackground(settings);
    doc.style.setProperty('--font-scale', common.settingsStore.get('fontScale') || 1); 
    const undoButton = document.getElementById("undoButton");
    const resetButton = document.getElementById("resetButton")
    undoButton.addEventListener('click', async undo => {
        customRouteSteps.manifest.pop();  
        if (customRouteSteps?.manifest?.length == 0) {
            delete customRouteSteps.manifest;
        }
        await applyRoutev4();        
    });
    
    resetButton.addEventListener('click', async ev => {
        resetMap();
    });
    courseSelect.addEventListener('change', async ev => {
        resetMap();
    });
    customRouteSelect.addEventListener('change', async ev => {
        loadCustomRoute();
    })
    
    worldList = await common.getWorldList();       
    zwiftMap = createZwiftMap();
    spawnPointArrow = zwiftMap.addPoint([0, 0], 'spawnPoint');
    spawnPointArrow.toggleHidden(true);
    window.zwiftMap = zwiftMap;  // DEBUG
    window.MapEntity = map.MapEntity;
    if (settings.profileOverlay) {
        const point = zwiftMap.addPoint([0, 0], 'circle');
        point.toggleHidden(true);
        elProfile = createElevationProfile();
        elProfile.chart.on('updateAxisPointer', ev => {
            const pos = elProfile.curvePath.nodes[ev.dataIndex]?.end;
            point.toggleHidden(!pos);
            if (pos) {
                point.setPosition(pos);
            }
        });
    };    
    if (courseId != null) {
        
        if (!settings.showMap) {            
            document.getElementById("mapDiv").style.visibility = "hidden"
        }
        doc.classList.add('explore');
        doc.querySelector('#titlebar').classList.add('always-visible');
        let zoomLevel = 0.3;
        let verticalOffset = 0;
        if (courseId == 13) {
            zoomLevel = 0.2;
            verticalOffset = 0.2;
        }
        if (courseId == 7) {
            zoomLevel = 0.2;
        }
        if (courseId == 8) {
            zoomLevel = 0.18
        }
        zwiftMap.setZoom(zoomLevel);
        zwiftMap.setTiltShift(0);
        zwiftMap.setVerticalOffset(verticalOffset);
        zwiftMap._mapTransition.setDuration(500);
        distanceSelect.value = "";        
        await applyCourse();
        infoPanel.innerHTML = "To begin, choose a spawn point by clicking on one of the red arrows.<br><br>Note that some have arrows pointing in both directions, be sure to choose the one facing in the direction that you want to start."
        
        
    } else {
        console.log("No courseId, This shouldn't happen")
    }
    common.settingsStore.addEventListener('changed', ev => {
        const changed = ev.data.changed; 
        settings = common.settingsStore.get()
        if (changed.has('solidBackground') || changed.has('backgroundColor')) {
            setBackground();
        } else if (changed.has('profileHeight')) {
            if (elProfile) {
                elProfile.el.style.setProperty('--profile-height', changed.get('profileHeight') / 100);
                elProfile.chart.resize();
            }
        } else if (changed.has('avoidRepackRush')) {
            avoidRepackRush = changed.get('avoidRepackRush')
        } else if (changed.has('fontScale')) {
            changeFontScale();
        } else if (changed.has('showElevationMaxLine')) {
            elProfile.showElevationMaxLine = changed.get('showElevationMaxLine')
        }
        
    });
    
}


export async function settingsMain() {
    common.initInteractionListeners();
    (await common.initSettingsForm('form'))();
}
