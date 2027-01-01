import * as Locale from '/shared/sauce/locale.mjs';
import * as Common from '/pages/src/common.mjs';
import {Color} from '/pages/src/color.mjs';
import * as EC from '/pages/deps/src/echarts.mjs';
import * as Theme from '/pages/src/echarts-sauce-theme.mjs';
import * as zen from './segments-xCoord.mjs';

EC.registerTheme('sauce', Theme.getTheme('dynamic'));

const H = Locale.human;

function getSubgroupLazy(id) {
    const sg = Common.getEventSubgroup(id);
    if (!sg || sg instanceof Promise) {
        return null;
    }
    return sg;
}

export const themeColorRanges = [
        {
            id: "vv",
            name: "Veloviewer (ish)",
            ranges: [
                {min: -0.5, r: 0, g: 0, b: 255}, // catch for extremes
                {min: -0.17, r: 43, g: 0, b: 255},
                {min: -0.09, r: 0, g: 170, b: 255},
                {min: -0.04, r: 0, g: 213, b: 255},
                {min: -0.00, r: 0, g: 255, b: 255},
                {min: 0.00, r: 96, g: 223, b: 32},
                {min: 0.025, r: 255, g: 255, b: 0},
                {min: 0.085, r: 255, g: 166, b: 0},
                {min: 0.105, r: 204, g: 65, b: 0},
                {min: 0.15, r: 255, g: 4, b: 0},
                {min: 0.5, r: 108, g: 0, b: 0} // catch for extremes
                //{min: 0.5, r: 255, g: 238, b: 153} // catch for extremes
            ]
        },{
            id: "cvdBuRd",
            name: "CVD-BuRd",
            ranges: [
                {min: -0.5, r: 33, g: 102, b: 172}, // catch for extremes
                {min: -0.17, r: 67, g: 147, b: 195},
                {min: -0.09, r: 146, g: 197, b: 222},
                {min: -0.04, r: 209, g: 229, b: 240},
                {min: -0.00, r: 247, g: 247, b: 247},
                {min: 0.00, r: 247, g: 247, b: 247},
                {min: 0.015, r: 253, g: 219, b: 199},
                {min: 0.055, r: 244, g: 165, b: 130},
                {min: 0.105, r: 214, g: 96, b: 77},
                {min: 0.17, r: 178, g: 24, b: 43},
                {min: 0.5, r: 255, g: 238, b: 153} // catch for extremes
            ]
        },{
            id: "cvdPRGn",
            name: "CVD-PRGn",
            ranges: [
                {min: -0.5, r: 118, g: 42, b: 131}, // catch for extremes
                {min: -0.17, r: 153, g: 112, b: 171},
                {min: -0.09, r: 194, g: 165, b: 207},
                {min: -0.04, r: 231, g: 212, b: 232},
                {min: -0.00, r: 247, g: 247, b: 247},
                {min: 0.00, r: 247, g: 247, b: 247},
                {min: 0.015, r: 217, g: 240, b: 211},
                {min: 0.055, r: 172, g: 211, b: 158},
                {min: 0.105, r: 90, g: 174, b: 97},
                {min: 0.17, r: 27, g: 120, b: 55},
                {min: 0.5, r: 255, g: 238, b: 153} // catch for extremes
            ]
        },{
            id: "cvdSunset",
            name: "CVD-Sunset",
            ranges: [
                {min: -0.5, r: 54, g: 75, b: 154}, // catch for extremes
                {min: -0.17, r: 74, g: 123, b: 183},
                {min: -0.09, r: 152, g: 202, b: 225},
                {min: -0.04, r: 194, g: 228, b: 239},
                {min: -0.00, r: 255, g: 255, b: 191},
                {min: 0.00, r: 255, g: 255, b: 191},
                {min: 0.015, r: 254, g: 218, b: 139},
                {min: 0.055, r: 246, g: 126, b: 75},
                {min: 0.105, r: 221, g: 61, b: 45},
                {min: 0.17, r: 165, g: 0, b: 38},
                {min: 0.5, r: 255, g: 255, b: 255} // catch for extremes
            ]
        }
    ]
const worldList = await Common.getWorldList();
export class SauceElevationProfile {

    leadinColor = '#37f';
    weldColor = '#fa0';

    constructor(elOptions) {    
        //console.log("elOptions", elOptions)    
        for (let [key, value] of Object.entries(elOptions)) {
            this[key] = value;
        };
        this.catColors = {
            'A': '#d93826',
            'B': '#44d926',
            'C': '#19e5e6',
            'D': '#e5e619',
            'E': '#7f19e6',
        }
        this.cats = ["A", "B", "C", "D", "E"];
        if (this.lineTypeFinish.includes("[")) {
            this.lineTypeFinish = JSON.parse("[" + this.lineTypeFinish + "]")[0];
            //console.log("this.lineTypeFinish", this.lineTypeFinish)
        };        
        this.beaconSubs = [];
        this.watchingSpeedData = [];
        this.refresh = this.fastUpdates ? 200 : 1000;
        this.lastEstimatedTime = Date.now();
        this._lastRender = 0;
        this._refreshTimeout = null;
        this.finishSymbol = 'path://M 10 0 H 25 V 50 H 10 Z M 42.5 0 H 57.5 V 50 H 42.5 Z M 75 0 H 90 V 50 H 75 Z';
        this.powerupArchSymbol = 'path://M 0 50 A 50 50 0 0 1 100 50 L 88 50 A 38 38 0 0 0 12 50 Z';
        this.piePinCanvas = document.createElement('canvas');
        this.piePinSize = 100;
        this.piePinCanvas.width = this.piePinCanvas.height = this.piePinSize ;
        this.piePinCtx = this.piePinCanvas.getContext('2d');
        this._setRoadOrRoute = Common.asyncSerialize((fn, args) => fn.apply(this, args));
        this.el.classList.add('sauce-elevation-profile-container');
        this.chart = EC.init(this.el, 'sauce', {renderer: 'svg'});
        this.chart.setOption({
            animation: false,
            tooltip: {
                className: 'elevation-tooltip',
                transitionDuration: 0,
                trigger: 'axis',
                appendTo: document.body,
                padding: 0,
                formatter: entries => {
                    
                    const markPointSeries = this.chart.getOption().series.find(x => x.id === "mark-points");
                    const watchingData = markPointSeries?.data.find(x => x.name === this.watchingId);
                    const hoverDistance = entries[0].axisValue;
                    const disttoWatching = hoverDistance - watchingData?.value[0];
                    let dist, grade;
                    const notables = [];
                    const noted = new Set();
                    for (let i = 0; i < entries.length; i++) {
                        const entry = entries[i];
                        this.hoverPoint = entry.axisValue;
                        if (this.menu?.style.display === 'block') {
                            this.hideContextMenu();
                        }
                        /*
                        if (entry.componentType !== 'series') {
                            debugger;
                        */
                        if (noted.has(entry.seriesId)) {
                            continue;
                        }
                        noted.add(entry.seriesId);
                        if (entry.seriesId === 'elevation') {
                            ({0: dist, 2: grade} = entry.value);
                        } else if (entry.seriesId.startsWith('segment-')) {
                            const {segment, grade} = entry.value[2];
                            const hDist = H.distance(segment.distance, {suffix: true, html: true});
                            const hGrade = this._tooltipGrade(grade);
                            //console.log("entry", entry)
                            //debugger
                            //const segmentStart = parseInt(entry.data[2].offset);
                            const segmentStart = this._distances[entry.value[2].start];
                            //const segmentEnd = parseInt(entry.data[2].offset + entry.data[2].distance);
                            const segmentEnd = this._distances[entry.value[2].end];
                            let segmentOutput = "";
                            segmentOutput += H.distance(segmentStart, {suffix: true, html: true});
                            segmentOutput += " &#x21E2; ";
                            segmentOutput += H.distance(segmentEnd, {suffix: true, html: true});
                            //const segmentOutput = `${(segmentStart / 1000).toFixed(1)}km &#x21E2; ${(segmentEnd / 1000).toFixed(1)}km`;                            
                            notables.push(`${entry.seriesName}: ${hDist} ${hGrade}<br>${segmentOutput}`);
                            //console.log("segment entry", entry)
                        } else if (entry.seriesId.startsWith('sector-')) {
                            const {distance} = entry.value[2];
                            const hDist = H.distance(distance, {suffix: true, html: true});
                            notables.push(`${entry.seriesName}: ${hDist}`);
                        }   
                    }                    
                    let distToGo = "";
                    if (disttoWatching > 0 && disttoWatching < 1000) {
                        distToGo += `<br>To Go: ${parseInt(disttoWatching)}m`;
                    } else if (disttoWatching > 1000) {
                        distToGo += `<br>To Go: ${(disttoWatching / 1000).toFixed(1)}km`;
                    }
                    return this._tooltipFormat(
                        ...notables, `Dist: ${H.distance(dist, {suffix: true, html: true})} ${this._tooltipGrade(grade)} ${distToGo}`
                        );
                },
                axisPointer: {z: -1},
            },
            xAxis: {
                type: 'value',
                boundaryGap: false,
                show: false,
                min: 'dataMin',
                max: 'dataMax',
            },
            yAxis: {
                id: "elevationY",
                show: false,
                type: 'value',
            },
            // Must stub out some basic series data to handle early onResize (pre-data)
            series: [{
                id: 'elevation',
                type: 'line'
            }, {
                id: 'mark-points',
                type: 'custom',
                renderItem: () => {}
            }],
        });
        this.courseId = null;
        this.athleteId = null;
        this.watchingId = null;
        this.roads = null;
        this.marks = new Map();
        this._statesQueue = [];
        //this.activePowerUps = [];
        this._busy = false;
        this.onResize();
        this._resizeObserver = new ResizeObserver(() => this.onResize());
        this._resizeObserver.observe(this.el);
        this._resizeObserver.observe(document.documentElement);
        this.chart.on('datazoom', (zoomies) => { 
            const isWheelZoom = Array.isArray(zoomies.batch);
            if (isWheelZoom) {
                if (zoomies.batch[0].start === 0 && zoomies.batch[0].end === 100) {
                    // wheel zoom out fully
                    this.manualZoom = false;
                    document.getElementById("unZoom").classList.add("hidden")
                } else {
                    this.manualZoom = true;
                    document.getElementById("unZoom").classList.remove("hidden")
                }
                //console.log("manualZoom", this.manualZoom);
            }
            //console.log('zoomies', zoomies)
            //console.log(`Zoom range: ${zoomies.startValue} - ${zoomies.endValue}`)
            this.onZoom(zoomies);
        });
        /*
        this.chart.dispatchAction({
            type: 'takeGlobalCursor',
            key: 'brush',
            brushOption: {
                brushType: 'lineX',
                brushMode: 'single'
            }
        });
        */
       
        this.chart.on('brushEnd', function (params) {
            //console.log("brushEnd", params)
            const areas = params.areas;

            if (!areas.length) {
                return;
            }
            const coordRange = areas[0].coordRange;
            const startValue = Math.min(...coordRange);
            const endValue = Math.max(...coordRange);            
            
            elProfile.chart.dispatchAction({
                type: 'dataZoom',
                dataZoomIndex: 0,
                startValue,
                endValue
            });
            elProfile.zoomedIn = true;
            elProfile.zoomStart = startValue;
            elProfile.zoomEnd = endValue;
            elProfile.manualZoom = true;
            document.getElementById("unZoom").classList.remove("hidden")
            // Clear the brush selection
            elProfile.chart.dispatchAction({
                type: 'brush',
                areas: []
            });
            
        });
        this.splitEmphasisRiders(this.emphasisRiders);

        const zr = this.chart.getZr();
        zr.on('contextmenu', event => {
            console.log("clicked at distance", this.hoverPoint)
            if (this.menu) {
                this.showContextMenu(event, this.hoverPoint);
            }
        });
        
        
        this.menuTimeout = null;
        this.menu = document.getElementById('chartContextMenu');
        this.menu?.addEventListener('click', event => {
            const item = event.target.closest('[data-action]');
            if (!item) return;
            console.log("menu item clicked", item)
            console.log("clicked xAxisPoint", this.clickedPoint)
            if (this.menu) {
                this.hideContextMenu();
            }
        });
        this.menu?.addEventListener('mouseleave', this.hideContextMenu());
        document.getElementById("unZoom")?.addEventListener("click", () => {
            this.zoomOut();
            this.manualZoom = false;
        })
    }

    destroy() {
        this._resizeObserver.disconnect();
        this.chart.dispose();
        this.el.remove();
    }

        _tooltipGrade(value) {
        if (Math.abs(value) < 0.005) {
            return '';
        }
        const pct = H.number(value * 100, {suffix: '%', precision: 1, fixed: true, html: true});
        return (value < 0 ? '<ms>downhill_skiing</ms> ' : '<ms>altitude</ms> ') + pct;
    }

    _tooltipFormat(primary, ...extra) {        
       return `<div class="line primary">${primary}</div>` +
            extra.map(x => `<div class="line">${x}</div>`).join('');
    }

    _updateFontSizes() {
        this._docFontSize = Number(getComputedStyle(document.documentElement).fontSize.slice(0, -2));
        this._elFontSize = Number(getComputedStyle(this.el).fontSize.slice(0, -2));
    }

    em(scale) {
        return this._elFontSize * scale;
    }

    rem(scale) {
        return this._docFontSize * scale;
    }

    onResize() {
        this._updateFontSizes();
        this.chart.resize();
        this.updateMarklines();
        //const axisPad = this.em(0.2);
        //const tooltipSize = 0.5;
        const topMargin = this.disableAthletePoints ? 0.1 : 1;
        this.chart.setOption({
            grid: {top: this.em(topMargin), right: 0, bottom: 0, left: 0},
            series: [{
                id: 'mark-points',
                data: [], // Only known way to get custom series to resize things
            }],
        });        
        this.renderAthleteStates([], /*force*/ true);
    }

    setCourse = Common.asyncSerialize(async function(id) {
        if (id === this.courseId) {
            return;
        }
        this.courseId = id;
        this.road = null;
        this.route = null;
        this.routeId = null;
        this.marks.clear();
        this.roads = (await Common.getRoads(id)).concat(await Common.getRoads('portal'));
    });

    setAthlete(id) {
        if (id === this.athleteId) {
            return;
        }
        console.debug("Setting self-athlete:", id);
        if (this.athleteId != null && this.marks.has(this.athleteId)) {
            this.marks.get(this.athleteId).self = false;
        }
        this.athleteId = id;
        if (id != null && this.marks.has(id)) {
            const mark = this.marks.get(id);
            mark.watching = false;
            mark.self = true;
        }
    }

    setWatching(id) {
        if (id === this.watchingId) {
            return;
        }
        console.debug("Setting watching-athlete:", id);
        if (this.watchingId != null && this.marks.has(this.watchingId)) {
            this.marks.get(this.watchingId).watching = false;
        }
        this.watchingId = id;
        if (id != null && id !== this.athleteId && this.marks.has(id)) {
            this.marks.get(id).watching = true;
        }
    }

    _resetPath() {
        this.curvePath = null;
        this._distances = null;
        this._elevations = null;
        this._grades = null;
        this._roadReverse = null;
        this.road = null;
        this.route = null;
        this.routeId = null;
        this.routePrelude = null;
        this.eventSubgroupId = null;
        this.eventInfo = null;
        this.lapStartIndex = null;
        this.routeLaps = null;
        this.zoomedIn = null;
        this.zoomedLap = null;
        this.zoomStart = null;
        this.zoomEnd = null;
        this.manualZoom = null;
    }

    clear() {
        this._resetPath();
        this.setData([], [], []);
    }

    setRoad(...args) {
        return this._setRoadOrRoute(this._setRoad, args);
    }

    async _setRoad(id, reverse=false) {
        this._resetPath();
        this.road = this.roads ? this.roads.find(x => x.id === id) : null;
        if (!this.road) {
            console.warn("Road not found:", id);
            return;
        }
        this._roadReverse = reverse;
        const roadDist = this.road.distances.at(-1);
        const innerRoadDist = this.road.curvePath.subpathAtRoadPercents(0, 1).distance() / 100;
        let distances, elevations, grades;
        if (reverse) {
            distances = this.road.distances.toReversed().map(x => roadDist - x);
            elevations = this.road.elevations.toReversed();
            grades = this.road.grades.slice(1).toReversed().map(x => -x);
            grades.unshift(grades[0]);
            this.curvePath = this.road.curvePath.toReversed();
        } else {
            distances = this.road.distances.slice();
            elevations = this.road.elevations.slice();
            grades = this.road.grades.slice();
            this.curvePath = this.road.curvePath;
        }
        const dirSegments = this.road.segments ?
            this.road.segments.filter(x => !!x.reverse === !!reverse) :
            [];
        const segmentMap = new Map((await Common.getSegments(dirSegments.map(x => x.id)))
            .map(x => [x.id, x]));
        const arches = dirSegments.map(x => {
            // some segments start at end and loop..
            const modDist = (x.offset + x.distance) % innerRoadDist;
            return {
                givesPowerUp: segmentMap.get(x.id).givesPowerUp,
                segmentId: x.id,
                segment: segmentMap.get(x.id),
                index: Common.binarySearchClosest(distances, modDist),
            };
        });
        const segments = dirSegments.filter(x => !segmentMap.get(x.id).loop).map(x => {
            const start = Common.binarySearchClosest(distances, x.offset);
            const end = Common.binarySearchClosest(distances, x.offset + x.distance);
            return {...x, start, end, segment: segmentMap.get(x.id)};
        });
        this.setData(distances, elevations, grades, {arches, segments});
        const prelude = "";        
        //this.zenSegmentData = await this.setSegmentData(prelude, {segments, arches});
        this.setSegmentDataFromChart();

    }

    setRoute(...args) {
        return this._setRoadOrRoute(this._setRoute, args);
    }

    async _setRoute(id, {laps=1, distance, eventSubgroupId, hideLaps, prelude='leadin'}={}) {
        this._resetPath();
        let eventSubgroup;
        let eventInfo;
        if (eventSubgroupId) {
            eventSubgroup = await Common.getEventSubgroup(eventSubgroupId);
            
            if (!eventSubgroup) {
                console.warn('Event subgroup not found:', eventSubgroupId);
                return;
            }
            eventInfo = await Common.getEvent(eventSubgroup.eventId);
            if (eventInfo) {
                this.eventInfo = eventInfo;
            }
            this.eventPowerups = zen.getEventPowerups(eventSubgroup);
            this.eventSubgroupId = eventSubgroupId;
            this.routeId = eventSubgroup.routeId;
            laps = eventSubgroup.laps;
            distance = eventSubgroup.distanceInMeters;
        } else {
            this.routeId = id;
            this.eventPowerups = [];
        }
        //this.route = await Common.getRoute(this.routeId, {prelude});
        //this.route = await zen.getZenRoute(this.routeId, {prelude});
        this.route = await zen.validateSegments(this.routeId, {prelude});
        if (!this.route) {
            console.warn("Route not found:", this.routeId);
            this.routeId = null;
            return;
        }
        if (this.route.routeId === 999999999) {
            this.zenCustomRouteTs = this.route.ts;
            this.zenCustomRoute = true;
        } else {
            this.zenCustomRouteTs = null;
            this.zenCustomRoute = false;
        }
        //debugger
        /*
        const segmentIds = new Set(this.route.segments.map(x => x.id)
            .concat(this.route.arches.map(x => x.segmentId)));
        const segmentMap = new Map((await Common.getSegments(Array.from(segmentIds))).map(x => [x.id, x]));
        */
        // Not all arches match segments but they can provide powerups.
        
        const worldMeta = worldList.find(x => x.courseId === this.route.courseId); 
        //const courseRoads = await Common.getRoads(this.route.courseId);
        const segmentCacheIds = Array.from(new Set(this.route.segments
            .map(x => x.id).concat(this.route.arches.map(x => x.segmentId))));
        //debugger
        const segmentCache = new Map((await Common.getSegments(segmentCacheIds)).map(x => [x.id, x]));
        this.routePrelude = prelude;
        this.curvePath = this.route.curvePath.slice(); // XXX kill
        if (distance) {
            laps = this.route.supportedLaps ? 1e4 : 1;
        }
        const distances = Array.from(this.route.distances);
        const elevations = Array.from(this.route.elevations);
        const grades = Array.from(this.route.grades);
        const lapOffsets = [];
        const lapSectIdx = this.route.sections.findIndex(x => !x.leadin && !x.weld);
        this.lapStartIndex = this.curvePath.nodes.findIndex(x => x.index === lapSectIdx);
        const preludeDist = distances[this.lapStartIndex];
        //debugger        
        const allSegments = this.route.segments.map(x => {
            const start = Common.binarySearchClosest(distances, x.offset + preludeDist);
            const startDistance = x.offset + preludeDist;
            const end = Common.binarySearchClosest(distances, x.offset + preludeDist + x.distance);
            const endDistance = x.offset + preludeDist + x.distance;
            const thisSegment = segmentCache.get(x.id);
            //const segmentRoad = courseRoads.find(road => road.id === thisSegment.roadId);
            const segmentRoad = this.roads.find(road => road.id === thisSegment.roadId);
            const startPoint = segmentRoad.curvePath.pointAtRoadPercent(thisSegment.roadStart);
            const endPoint = segmentRoad.curvePath.pointAtRoadPercent(thisSegment.roadFinish);
            const startElevation = Common.zToAltitude(worldMeta, startPoint[2]);
            const endElevation = Common.zToAltitude(worldMeta, endPoint[2]);
            //debugger
            //return {...x, start, end, segment: segmentMap.get(x.id)};
            const zenGrade = (endElevation - startElevation) / (endDistance - startDistance);
            const grade = (elevations[end] - elevations[start]) / (distances[end] - distances[start]);
            return {...x, start, startDistance, startElevation, end, endDistance, endElevation, grade, zenGrade, segment: segmentCache.get(x.id)};
        });        
        const allArches = this.route.arches.map(x => ({
            ...x,
            //segment: segmentMap.get(x.segmentId),
            segment: segmentCache.get(x.segmentId),
            index: Common.binarySearchClosest(distances, x.offset + preludeDist),
            startDistance: x.offset + preludeDist
        }));
        //debugger
        const sectors = [];
        if (this.lapStartIndex) {
            if (!hideLaps) {
                lapOffsets.push(preludeDist);
            }
            sectors.push({
                name: prelude === 'leadin' ? 'Leadin' : 'Interlude',
                color: prelude === 'leadin' ? this.leadinColor : this.weldColor,
                start: 0,
                end: this.lapStartIndex - 1,
                distance: preludeDist,
            });
        }
        this.routeLaps = [{
            lap: 0,
            index: 0,
            offsetDistance: 0,
            distance: distances.at(-1),
        }];
        const segments = allSegments.filter(x => prelude === 'leadin' ? !x.weldOnly : !x.leadinOnly);
        const arches = allArches.filter(x => prelude === 'leadin' ? !x.weldOnly : !x.leadinOnly);
        //debugger
        if (laps > 1) {
            const lapSlice = this.route.curvePath.slice(this.lapStartIndex);
            const lapDistances = this.route.distances.slice(this.lapStartIndex).map(x => x - preludeDist);
            const lapElevations = this.route.elevations.slice(this.lapStartIndex);
            const lapGrades = this.route.grades.slice(this.lapStartIndex);
            for (let lap = 1; lap < laps; lap++) {
                const lapEntry = {
                    lap,
                    index: distances.length,
                    offsetDistance: distances.at(-1),
                };
                this.routeLaps.push(lapEntry);
                if (!hideLaps) {
                    lapOffsets.push(distances.at(-1));
                }
                if (this.route.lapWeldPath) {
                    const dOfft = distances.at(-1);
                    const weld = this.route.lapWeldData;
                    sectors.push({
                        name: 'Interlude',
                        color: this.weldColor,
                        start: distances.length,
                        end: distances.length + weld.distances.length - 1,
                        distance: weld.distances.at(-1),
                    });
                    for (let i = 0; i < weld.distances.length; i++) {
                        distances.push(dOfft + weld.distances[i]);
                        elevations.push(weld.elevations[i]);
                        grades.push(weld.grades[i]);
                    }
                    this.curvePath.extend(this.route.lapWeldPath);  // NOTE: has no nodes[].index values
                }
                for (const x of allSegments) {
                    if (!x.leadinOnly) {
                        segments.push({
                            ...x,
                            start: distances.length + x.start - this.lapStartIndex,
                            startDistance: distances.at(-1) + x.offset,
                            end: distances.length + x.end - this.lapStartIndex,
                            endDistance: distances.at(-1) + x.offset + x.distance,
                            lap: lap
                        });
                    }
                }
                for (const x of allArches) {
                    if (!x.leadinOnly) {
                        arches.push({
                            ...x, 
                            index: distances.length + x.index - this.lapStartIndex, 
                            startDistance: distances.at(-1) + x.offset,
                            lap: lap});
                    }
                }
                this.curvePath.extend(lapSlice);
                const dOfft = distances.at(-1);
                for (let i = 0; i < lapDistances.length; i++) {
                    distances.push(dOfft + lapDistances[i]);
                    elevations.push(lapElevations[i]);
                    grades.push(lapGrades[i]);
                }
                lapEntry.distance = distances.at(-1) - lapEntry.offsetDistance;
                if (distance && distances.at(-1) >= distance) {
                    break;
                }
            }
        }
        //debugger
        if (distance) {
            while (distances[distances.length - 1] > distance) {
                distances.pop();
                elevations.pop();
                grades.pop();
            }
            while (segments.length && segments.at(-1).end >= distances.length) {
                segments.pop();
            }
            while (arches.length && arches.at(-1).index >= distances.length) {
                arches.pop();
            }
            const lapEntry = this.routeLaps.at(-1);
            lapEntry.distance = distances.at(-1) - lapEntry.offsetDistance;
            this.curvePath = this.curvePath.slice(0, distances.length); // XXX KILL
        }
        const len = distances.length;
        if (this.curvePath.nodes.length !== len || elevations.length !== len || grades.length !== len) {
            console.error('Internal Alignment Error');
        }
        this.setData(distances, elevations, grades, {lapOffsets, segments, sectors, arches});
        this.setXAxis();        
        this.setFontScale();
        this.updateMarklines();
        this.setYAxis();
        this.updateSegmentShading();
        //this.zenSegmentData = await this.setSegmentData(prelude, {lapOffsets, segments, sectors, arches, laps});
        this.setSegmentDataFromChart();
        this.lapOffsets = lapOffsets;
        window.chart = this.chart;
        if (this.zoomClickAndDrag) {
            this.chart.dispatchAction({
                type: 'takeGlobalCursor',
                key: 'brush',
                brushOption: {
                    brushType: 'lineX',
                    brushMode: 'single'
                }
            });
        }
        console.log("this.route", this.route)
        const chartMarkLines = this.chart.getOption().series[0].markLine.data.filter(x => Array.isArray(x) && x.some(y => y.id != "maxLine"));
        chartMarkLines.sort((a,b) => a[0].xAxis - b[0].xAxis);
        for (let i = 0;i < chartMarkLines.length; i++) {
            //console.log(`Chart Line ${i} ${chartMarkLines[i][0].xAxis}, zenLine ${this.zenSegmentData[i].markLine}`)
        }
        //debugger
        return this.route;
    }

    setData(distances, elevations, grades, options={}) {
        this.segmentFontSize = this.em(this.fontScale * 0.25);
        this._distances = distances;
        this._elevations = elevations;
        this._grades = grades;
        this._yMax = Math.max(...elevations);
        this._yMin = Math.min(...elevations);
        const yAxisOffset = this.yAxisMin;
        const minEl = Math.max(this._yMin + yAxisOffset, this._yMax);
        const vRange = minEl - this._yMin;
        this.vRange = vRange;
        // Echarts bug requires floor/ceil to avoid missing markLines
        this._yAxisMin = Math.floor(this._yMin - (vRange * 0.10));        
        this._yAxisMax = Math.ceil(minEl + (vRange * 0.10));
        const commonSeriesOptions = {
            type: 'line',
            symbol: 'none',
        };
        const markLineData = [];
        
        if (this.showLapMarker && options.lapOffsets && options.lapOffsets.length > 1) {
            for (const [i, distance] of options.lapOffsets.entries()) {
                markLineData.push([{
                    xAxis: distance,
                    yAxis: this._yAxisMin,
                    symbol: 'none',
                    lineStyle: {
                        width: this.em(0.12),
                        type: 'solid',
                        color: '#dd9c',
                        cap: 'round',
                    },
                    id: 'lapMarker',
                    name: `Lap ${i + 1}`,
                    label: {
                        show: this.showLapMarker,
                        rotate: this.segmentTextDirection === "bottom" ? 90 : -90,
                        position: this.segmentTextDirection === "bottom" ? 'insideEndBottom' : 'insideEndTop',
                        align: this.segmentTextDirection === "bottom" ? 'right' : 'Right',
                        fontFamily: 'Arial',
                    },
                    emphasis: {
                       lineStyle: {
                            color: '#eea',
                        },
                    },
                    tooltip: {
                        trigger: 'item',
                        appendTo: document.body,
                        formatter: entry => this._tooltipFormat(`${entry.name} of ${options.lapOffsets.length}`),
                    },
                }, {
                    symbol: 'none',
                    xAxis: distance,
                    id: 'lapMarkerSymbol',
                    yAxis: elevations[Common.binarySearchClosest(distances, distance)],
                    emphasis: {
                        lineStyle: {
                            color: '#eea',
                            width: this.em(0.16),
                        },
                    },
                }]);
            }
        }
        //if (this.showElevationMaxLine) {
            this.setMaxLine(distances, elevations, markLineData);
        //}
        if (options.markLines) {
            markLineData.push(...options.markLines);
        }
        const seriesExtra = [];
        this.routeSegmentRanges = [];
        if (options.sectors) {
            let segmentShadingHeight;
            if (this.segmentShading === "both" || this.segmentShading === "bottom") {
                segmentShadingHeight = vRange * 0.02 + this._yAxisMin;
            } else {
                segmentShadingHeight = -100
            }
            for (const sector of options.sectors) {
                //debugger
                this.routeSegmentRanges.push({
                    start: distances[sector.start],
                    end: distances[sector.end],
                    leadin: true,
                    color: sector.color
                })
                seriesExtra.push({
                    ...commonSeriesOptions,
                    zlevel: seriesExtra.length + 2,
                    id: `sector-${sector.name}-${seriesExtra.length}`,
                    name: sector.name,
                    smooth: true,
                    lineStyle: {width: 0},
                    emphasis: {
                        areaStyle: {
                            opacity: this.colorScheme != "sauce" ? (this.gradientOpacity + 0.2) : 0.5,
                            //opacity: sector.opacity != null ? sector.opacity + 0.1 : 0.5,
                            //opacity: this.colorScheme != "sauce" && this.segmentShading === "full" ? this.gradientOpacity + 0.2 : 0.5,
                        },
                    },
                    areaStyle: {
                        color: sector.color,
                        opacity: sector.opacity ?? 0.4,
                        origin: 'start',
                    },
                    data: distances.slice(sector.start, sector.end + 1).map((x, i) => [x, elevations.at(i + sector.start), sector]),
                    data: ((this.colorScheme != "sauce" || this.segmentShading === "none") && this.segmentShading != "full") ?
                        distances.slice(sector.start, sector.end + 1).map((xx, i) => [xx, Math.min(segmentShadingHeight, elevations.at(i + sector.start)), sector]) :                        
                        distances.slice(sector.start, sector.end + 1).map((xx, i) => [xx, elevations.at(i + sector.start), sector]),
                });
            }
        }
        if (options.segments) {
            this.segmentFinishes = [];
            const loopSegmentHeight = vRange * 0.08 + this._yAxisMin;
            let segmentShadingHeight;
            if (this.segmentShading === "both" || this.segmentShading === "bottom") {
                segmentShadingHeight = (vRange * 0.01 * this.shadingThickness) + this._yAxisMin;
            } else {
                segmentShadingHeight = -100
            }
            
            for (const x of options.segments) {
                const loop = x.segment.loop || Math.abs(x.segment.roadFinish - x.segment.roadStart) > 0.98;  
                this.routeSegmentRanges.push({
                    start: x.startDistance,
                    end: x.endDistance
                    //start: distances[x.start],
                    //end: distances[x.end]
                })
                seriesExtra.push({
                    ...commonSeriesOptions,
                    zlevel: (loop ? 0 : 1) + (seriesExtra.length + 2),
                    id: `segment-${x.id}-${seriesExtra.length}`,
                    name: x.segment.name,
                    smooth: true,
                    emphasis: {
                        areaStyle: {
                            opacity: this.colorScheme != "sauce" ? (this.gradientOpacity + 0.2) : 0.5,
                            //opacity: this.colorScheme != "sauce" && this.segmentShading === "full" ? this.gradientOpacity + 0.2 : 0.5,
                        },
                    },
                    lineStyle: loop ? {
                        width: 2,
                        type: 'dotted',
                        color: '#fff',
                        opacity: 0.6,
                    } : {
                        width: 0
                    },
                    areaStyle: loop ? {
                        color: '#5a6',
                        opacity: 0.6,
                        origin: 'start',
                    } : {
                        color: this.segmentShadingColor,
                        opacity: this.colorScheme != "sauce" ? (this.gradientOpacity + 0.1) : 0.4,
                        //opacity: this.colorScheme != "sauce" && this.segmentShading === "full"? (this.gradientOpacity + 0.1) : 0.4,
                        origin: 'start',
                    },
                    data: loop || ((this.colorScheme != "sauce" || this.segmentShading === "none") && this.segmentShading != "full") ?
                        //[[x.startDistance, segmentShadingHeight, x], [x.endDistance, segmentShadingHeight, x]] :
                        //distances.slice(x.start, x.end + 1).map((xx, i) => [xx, elevations.at(i + x.start), x]) :
                        distances.slice(x.start, x.end + 1).map((xx, i) => [xx, segmentShadingHeight, x]) :
                        distances.slice(x.start, x.end + 1).map((xx, i) => [xx, elevations.at(i + x.start), x]),
                });
                //debugger
                // nudge the start and end distances and elevations to more precise locations.  Probably should have a better way than this to do it
                //if (this.segmentShading === "full" || this.colorScheme === "sauce") {
                    seriesExtra.at(-1).data[0][0] = x.startDistance
                    seriesExtra.at(-1).data[0][1] = x.startElevation
                    seriesExtra.at(-1).data.at(-1)[0] = x.endDistance
                    seriesExtra.at(-1).data.at(-1)[1] = x.endElevation
                //}
                //debugger
                //if (this.showSegmentStart) {                    
                    //const xAxis = distances[x.start];
                const xAxis = x.startDistance;
                const yAxisMinLine = Math.max((vRange * (this.lineLength / 100)), elevations[x.start] + (vRange * ((this.lineLength / 100) * 0.5)));
                const labelWidth = Math.abs(this._yAxisMin) + Math.min(this._yAxisMax, yAxisMinLine);
                //const segmentStart = distances[x.start];
                const segmentStart = x.startDistance;
                //const segmentEnd = distances[x.end];
                const segmentEnd = x.endDistance;
                const hDist = H.distance(x.distance, {suffix: true, html: true});
                let segmentOutput = "";
                segmentOutput += H.distance(segmentStart, {suffix: true, html: true});
                segmentOutput += " &#x21E2; ";
                segmentOutput += H.distance(segmentEnd, {suffix: true, html: true});
                const puImgs = this.setPuImgs(x)
                //debugger
                markLineData.push([{
                        xAxis,
                        yAxis: this._yAxisMin + 1,
                        symbol: 'none',
                        name: x.segment.name,
                        segment: x,
                        id: "segmentStart",
                        label: {
                            show: this.showSegmentStart && this.segmentNamePosition === "start" ? true : false,
                            formatter: x.segment.name,
                            rotate: this.segmentTextDirection === "bottom" ? 90 : -90,
                            fontSize: this.segmentFontSize,
                            position: this.segmentTextDirection === "bottom" ? 'insideEndTop' : 'insideEndBottom',
                            align: this.segmentTextDirection === "bottom" ? 'right': 'left',
                            overflow: this.longSegmentNames,
                            width: labelWidth,
                            lineHeight: this.fontScale * 12,
                            fontFamily: 'Arial',
                            color: this.textColor
                        },
                        lineStyle: {
                            width: this.showSegmentStart ? this.lineSize : 0,
                            type: this.lineType,
                            color: this.lineColor
                        },
                        emphasis: {
                            lineStyle: {
                                    color: '#fff',
                                    width: this.showSegmentStart ? this.lineSize + 1 : 0
                                },
                            label: {
                                show: this.showSegmentStart && this.segmentNamePosition === "start" ? true : false,
                            }
                        },
                        tooltip: {
                            trigger: 'item',
                            appendTo: document.body,
                            formatter: entry => this._tooltipFormat(`${entry.name}: ${hDist}<br>${segmentOutput}${puImgs}`),
                        },
                    }, {
                        id: "segmentStartSymbol",
                        xAxis,
                        yAxis: Math.min(this._yAxisMax, yAxisMinLine),
                        name: 'segmentLine',
                        symbol: 'none',
                        symbolRotate: -90,
                        symbolOffset: [0, '-25%'],
                        symbolSize: [this.em(0.2), this.em(0.26)],
                    }
                ]);
                //}
                //if (this.showSegmentFinish) {
                    //const xAxisFinish = distances[x.end];
                const xAxisFinish = x.endDistance;
                const yAxisMinLineFinish = Math.max((vRange * (this.lineLength / 100)), elevations[x.end] + (vRange * ((this.lineLength / 100) * 0.5)))
                const labelWidthFinish = Math.abs(this._yAxisMin) + Math.min(this._yAxisMax, yAxisMinLineFinish)
                //debugger
                //const segmentStart = distances[x.start];
                //const segmentEnd = distances[x.end];
                //const hDist = H.distance(x.distance, {suffix: true, html: true});
                segmentOutput = "";
                segmentOutput += H.distance(segmentStart, {suffix: true, html: true});
                segmentOutput += " &#x21E2; ";
                segmentOutput += H.distance(segmentEnd, {suffix: true, html: true});
                //debugger
                markLineData.push([{
                        xAxis: xAxisFinish,
                        yAxis: this._yAxisMin + 1,
                        symbol: 'none',
                        name: x.segment.name,
                        segment: x,
                        id: "segmentFinish",
                        label: {
                            show: this.showSegmentFinish && this.segmentNamePosition === "finish" ? true : false,
                            formatter: x.segment.name,
                            rotate: this.segmentTextDirection === "bottom" ? 90 : -90,
                            fontSize: this.segmentFontSize,
                            position: this.segmentTextDirection === "bottom" ? 'insideEndBottom' : 'insideEndTop',
                            overflow: this.longSegmentNames,
                            width: labelWidthFinish,
                            lineHeight: this.fontScale * 12,
                            fontFamily: 'Arial',
                            color: this.textColor,
                            align: this.segmentTextDirection === "bottom" ? 'right' : 'left',
                            padding: 5,
                            
                        },
                        lineStyle: {
                            width: this.showSegmentFinish ? this.lineSize : 0,
                            type: this.lineTypeFinish,
                            color: this.lineColor
                        },
                        emphasis: {
                            lineStyle: {
                                    color: '#fff',
                                    width: this.showSegmentFinish ? this.lineSize + 1 : 0
                                    //width: this.em(0.10),
                                },
                            label: {
                                show: this.showSegmentFinish && this.segmentNamePosition === "finish" ? true : false,
                            }
                        },
                        tooltip: {
                            trigger: 'item',
                            appendTo: document.body,
                            formatter: entry => this._tooltipFormat(`${entry.name}: ${hDist}<br>${segmentOutput}${puImgs}`),
                        },
                    }, {
                        id: "segmentFinishSymbol",
                        xAxis: xAxisFinish,
                        yAxis: Math.min(this._yAxisMax, yAxisMinLineFinish),
                        name: 'segmentLine',
                        symbol: this.showSegmentFinish ? this.finishSymbol : 'none',
                        symbolOffset: [0, '-70%'],
                        symbolSize: [12, 15],
                    }
                ]);
                //}
                this.segmentFinishes.push(xAxisFinish);
                //this.segmentFinishes.push(distances[x.end]);

            }
            //console.log("this.routeSegmentRanges", this.routeSegmentRanges)

        }
        
        if (options.arches) {
            //const allArches = [...options.arches]
            for (const arch of options.arches) {
                if (!arch.givesPowerUp) {
                    continue;
                }
                const xAxis = arch.startDistance;
                //const xAxis = distances[arch.index];
                const epsilon = 50;
                if (this.segmentFinishes?.find(x => x >= xAxis - epsilon && x <= xAxis + epsilon)) {
                    //console.warn("Skipping existing arch marker at", xAxis)
                    continue;
                }
                const yAxisMinLine = Math.max((vRange * (this.lineLength / 100)), elevations[arch.index] + (vRange * ((this.lineLength / 100) * 0.5)))
                //console.log("eventPowerups", this.eventPowerups)
                let puImgs = this.setPuImgs(arch);
                
                //debugger
                markLineData.push([{
                    id: "archLine",
                    xAxis,
                    yAxis: this._yAxisMin + 1,
                    symbol: 'none',
                    name: arch.segment.name,
                    segment: arch.segment,
                    label: {show: false},
                    lineStyle: {
                        width: this.showPowerupArches ? this.lineSize : 0,
                        type: this.lineTypeFinish,
                        color: this.lineColor
                    },
                    emphasis: {
                       lineStyle: {
                            color: '#fff',
                            width: this.showPowerupArches ? this.lineSize + 1 : 0
                        },
                        label: {
                            show: false
                        }
                    },
                    tooltip: {
                        trigger: 'item',
                        appendTo: document.body,
                        formatter: entry => this._tooltipFormat(`${entry.name} Arch @ ${H.distance(xAxis, {suffix: true, html: true})}<br>PowerUp(s):  ${puImgs}`),
                    },
                }, {
                    id: "archLineSymbol",
                    xAxis,
                    yAxis: Math.min(this._yAxisMax, yAxisMinLine),
                    name: "archLine",
                    symbol: this.showPowerupArches ? this.powerupArchSymbol : 'none',
                    symbolOffset: [0, '-100%'],
                    symbolSize: [20, 10],
                    itemStyle: {
                        color: 'transparent',
                        borderColor: '#fff',
                        borderWidth: 2
                    }
                }]);
            }
        }
        this.chart.dispatchAction({type: 'hideTip'}); // prevents errors if tooltip is visible
        this.setThemeColorStops(distances, grades);
        this.visualMap = [];
        
        //if (this.routeSegmentRanges?.length > 0 && this.colorScheme != "sauce") {
        if (this.routeSegmentRanges?.length > 0) {
            let pieces = [];
            for (const range of this.routeSegmentRanges) {
                //debugger
                pieces.push({
                    gt: range.start,
                    lte: range.end,
                    color: range.leadin ? range.color : this.hexToRgb(this.segmentShadingColor, (this.gradientOpacity * 1.5))
                    //color: range.leadin ? range.color : this.segmentShadingColor
                })
            }
            this.visualMap.push({
                show: false,
                type: 'piecewise',
                seriesIndex: 0,
                dimension: 0,
                pieces: pieces,
                outOfRange: {
                    color: 'transparent',
                    opacity: 0
                }

            })
        } else {
            //this.visualMap.length = 0;
            this.chart.setOption({
                visualMap: []
            },{
                replaceMerge: ['visualMap']
            })
        };
        this.chart.setOption({
            dataZoom: [{
                type: 'inside',
                xAxisIndex: 0,
                filterMode: 'none'
            },
            {
                type: 'inside',
                yAxisIndex: 0,
                filterMode: 'none'            
            }],
            brush: {
                //toolbox: ['lineX'],
                xAxisIndex: 0,
                brushMode: 'single',
                transformable: false,
                throttleType: 'debounce',
                throttleDelay: 300
            },
            xAxis: {},            
            yAxis: {
                id: "elevationY",
                min: this._yAxisMin,
                max: this._yAxisMax,
            },
            visualMap: this.colorScheme != "sauce" && this.visualMap.length > 0 ? this.visualMap : [],
            series: [{
                ...commonSeriesOptions,
                name: 'Elevation',
                id: 'elevation',
                smooth: true,
                emphasis: {disabled: true},
                encode: {
                    x: 0,
                    y: 1,
                    tooltip: [0, 1, 2]
                },
                lineStyle: {
                    //width: this.colorScheme === "sauce" ? 1.5 : 0
                    width: this.colorScheme === "sauce" || this.segmentShading === "top" || this.segmentShading === "both" ? this.shadingThickness : 0
                },                
                areaStyle: {
                    origin: 'start',
                    color:  {
                        type: 'linear',
                        x: 0,
                        y: 0,
                        x2: 1,
                        y2: 0,
                        colorStops: this.routeColorStops
                        /*
                        colorStops: distances.map((x, i) => {
                            const steepness = Math.abs(grades[i] / 0.12);
                            const color = Color.fromRGB(steepness, 0.4, 0.5 * steepness)
                                .lighten(-0.25)
                                .saturate(steepness - 0.33);
                            return {
                                offset: x / (distances[distances.length - 1] - distances[0]),
                                color: color.toString(),
                            };
                        }),
                        */
                    },
                    opacity: this.gradientOpacity
                },
                markLine: {
                    symbol: 'none',
                    emphasis: {disabled: false},
                    data: markLineData,
                },
                data: distances.map((x, i) => [x, elevations[i], grades[i]]),
            }, {
                id: 'mark-points',
                type: 'custom',
                smooth: true,
                z: 5,
                renderItem: (param, api) => {
                    let distance = api.value(0);
                    const elevation = api.value(1);
                    const visualGrade = api.value(2);
                    const isWatching = api.value(3);
                    const deemphasize = api.value(4);
                    const ghost = api.value(5);
                    const category = api.value(6);
                    const isTeamMate = api.value(7);
                    const isMarked = api.value(8);
                    const isFollowing = api.value(9);
                    const isPP = api.value(10);
                    const isBeacon = api.value(11);
                    const isLeaderSweep = api.value(12);                    
                    const wkg = api.value(13);
                    const isGroup = api.value(14);
                    let groupProportion = api.value(15);
                    let groupSize = api.value(16);
                    const isEmphasisRider = api.value(17);
                    const athleteId = api.value(18);
                    const gap = api.value(19);
                    const gapDistance = api.value(20);
                    /*
                    let activePowerUpInt = api.value(21);
                    
                    let activePowerUp;
                    if (!isNaN(activePowerUpInt)) {
                        activePowerUp = zen.puList[activePowerUpInt];
                    }
                    */
                    // finish this!!
                    /*
                    if (this.activePowerUps.find(x => x.athleteId === athleteId)) {
                        const puData = this.activePowerUps.find(x => x.athleteId === athleteId);
                        if (puData.pu != activePowerUp) {
                            console.warn("Mismatch on expected powerup.  values are: param.data?[21]", "api.ordinalRawValue(21)", api.ordinalRawValue(21), "api.value(21)", api.value(21))
                            activePowerUp = puData.pu;
                        } else {
                            console.log("Expected powerup matches")
                        }
                        //console.log("should be activepowerup", puData.pu, activePowerUp, athleteId)
                        
                        
                    }
                    */
                    const thisMark = this.marks.get(athleteId);
                    let thisBeaconData = {};
                    let beaconGapText = ``;
                    if (isBeacon) {
                        const beaconData = this.beaconSubs?.find(x => x.athleteId === athleteId);
                        if (beaconData?.data?.athleteId) {
                            thisBeaconData = beaconData.data;
                            if (thisBeaconData.athlete?.type === "PACER_BOT") {
                                const firstName = thisBeaconData.athlete?.firstName;
                                thisBeaconData.beaconColor = this.catColors[firstName];
                            }
                            //debugger
                        } else if (isLeaderSweep) {
                            thisBeaconData.beaconColor = thisMark?.isLeader ? this.catColors['D'] : this.catColors['A']
                        }
                        if (isPP && this.showRobopacers && this.showRobopacersGap) {
                            beaconGapText += `(${thisBeaconData?.state?.pacerBotGroupSize || ''})\n${thisBeaconData?.gapDistance > 0 ? '' : '\u21A6'} ${H.distance(Math.abs(thisBeaconData?.gapDistance), {suffix: true})}${thisBeaconData?.gapDistance > 0 ? '\u21A4' : ''}`
                        }
                    }
                    
                    if (thisMark && thisMark.xCoord != distance) {
                        //console.warn("xCoord", thisMark.xCoord, "and distance", distance, "don't match")
                        distance = thisMark.xCoord
                    }
                    const activePowerUp = thisMark?.state?.activePowerUp;
                    let empRider;
                    let ad;
                    let empText;
                    if (isEmphasisRider) {
                        empRider = this.emphasisRiders.find(x => x.athleteId === athleteId);                        
                        ad = Common.getAthleteDataCacheEntry(empRider?.athleteId);
                        empText = `${empRider?.nickName ? empRider.nickName : ad?.athlete?.firstName}`
                        if (this.showDistanceGap && gapDistance) {
                            empText += `\n${H.distance(gapDistance, {suffix: true})}`;
                        }
                        if (this.showTimeGap && gap) {
                            empText += `\n${H.timer(gap, {long: true})}`;
                        }
                    }
                    let pinSize = this.pinSize || 1;
                    let size;
                    if (isGroup && isWatching) {
                        const watchingGroup = this.groups?.find(x => x.watching);
                        if (watchingGroup) {
                            groupProportion = 1;
                            groupSize = watchingGroup.athletes.length
                        }
                    }
                    if (isGroup) {
                        pinSize = isWatching && groupProportion < 1 ? (pinSize * 1.2) + (groupProportion * 0.5) : pinSize + (groupProportion * 0.5)
                        size = isWatching || groupSize > 1 ? this.em(pinSize) : this.em(pinSize / 2);
                        //size = this.em(isWatching ? pinSize : isBeacon ? pinSize * 0.75 : (isFollowing || isMarked || isTeamMate) ? pinSize * 0.6 : deemphasize ? pinSize * 0.5 : pinSize * 0.38);
                    } else {
                        size = this.em(isWatching ? pinSize : isBeacon ? pinSize * 0.75 : (isFollowing || isMarked || isTeamMate) ? pinSize * 0.6 : deemphasize ? pinSize * 0.5 : pinSize * 0.38);
                    }
                    const beaconPath = "path://m 19.000923,56.950256 h 1.021954 V 100 h -0.963276 z m -1.266211,-22.991813 7.026027,-6.131803 -3.321394,9.069959 z m 3.832378,2.107806 a 2.4271723,2.3632993 0 0 1 -2.427172,2.3633 2.4271723,2.3632993 0 0 1 -2.427171,-2.3633 2.4271723,2.3632993 0 0 1 2.427171,-2.363299 2.4271723,2.3632993 0 0 1 2.427172,2.363299 z M 19.521675,13.903697 1.1291999,24.759155 1.2559791,46.349633 19.521675,57.20826 37.917319,46.859918 38.174047,25.015882 Z m 0.129951,10.475121 A 11.369386,11.369386 0 0 1 31.020536,35.747733 11.369386,11.369386 0 0 1 19.651624,47.116646 11.369386,11.369386 0 0 1 8.2827093,35.747733 11.369386,11.369386 0 0 1 19.651626,24.378818 Z M 1,11.858402 19.523156,1 38.174058,11.789339 38.046313,19.267666 19.581839,9.5589751 1.0932144,19.081236 Z";
                    const beaconColour = thisBeaconData?.beaconColor ? thisBeaconData.beaconColor : wkg <= 2.0 ? "#ffff00" : (wkg > 2.0 && wkg <= 3.0) ? "#00ffff" : (wkg > 3.0 && wkg < 4.0) ? "#00ff40" : "#ff0000"
                    const groupPath = "path://M 50,50 a 50,50 0 1,0 0,100 a 50,50 0 1,0 0,-100 M 50,150 L 50,250";
                    const position = api.coord([distance, elevation]);
                    //const size = this.em(isWatching ? 0.9 : deemphasize ? 0.26 : 0.38) * pinSize;

                    const catColor = category && this.catColors[category];
                    
                    let puSvg = "";
                    let puSize;
                    if (this.showPinPowerups && typeof(activePowerUp) === "string") {
                        puSvg = `/pages/images/powerups/${activePowerUp}.svg`;
                        puSize = size * this.pinPuSize;
                        //console.log("active powerup svg", puSvg)
                    }
                    //const puSvg = !(isNaN(activePowerUp)) ? `/pages/images/powerups/${zen.puList[activePowerUp]}.svg`
                    let thisGroup = isGroup ? this.groups?.find(x => x.athletes.some(y => y.athleteId === athleteId)) : null;
                    let pinPie;
                    if (this.colorPinsByCat && this.eventInfo?.cullingType === "CULLING_EVENT_ONLY") {
                        if (isGroup && thisGroup) {
                            pinPie = this.getPinPie(thisGroup, this.catColors, isWatching)
                            //console.log("pinPie", pinPie)
                            //debugger
                        } else if (isGroup && !thisGroup) {
                            thisGroup = this.groups?.find(x => x.id === athleteId);
                            if (thisGroup) {
                                pinPie = this.getPinPie(thisGroup, this.catColors, isWatching)
                            }
                        }
                    }
                    const extraText = isGroup ? {
                                        type: 'text',
                                        rotation: Math.atan(visualGrade),
                                        position: api.coord([distance, elevation]),
                                        style: {
                                            text: isGroup ? isWatching || groupSize > 1 ? groupSize : '' : '',
                                            x: 0,
                                            y: -size * 0.75,
                                            fontSize: size * 0.25,
                                            fontWeight: 'bold',
                                            textAlign: 'center',
                                            textVerticalAlign: 'middle',
                                            fill: pinPie? '#000000' : '#ffffff'
                                        }
                                    } : this.showPinPowerups && typeof(activePowerUp) === "string" ? {
                                        type: 'image',
                                        position: api.coord([distance, elevation]),
                                        rotation: Math.atan(visualGrade),
                                        style: {
                                            image: puSvg,
                                            x: -(puSize / 2),
                                            y: isWatching ? -size - (puSize * 0.75) : -size - puSize,
                                            width: isWatching ? puSize * 0.75: puSize,
                                            height: isWatching ? puSize * 0.75 : puSize
                                        }
                                    } : isPP && this.showRobopacers ? {
                                        type: 'text',
                                        position: api.coord([distance, elevation]),
                                        rotation: Math.atan(visualGrade),
                                        style: {
                                            text: `${thisBeaconData?.athlete?.sanitizedFullname || ''} ${beaconGapText}`,
                                            //text: `${thisBeaconData?.athlete?.sanitizedFullname || ''} (${thisBeaconData?.state?.pacerBotGroupSize || ''})\n${thisBeaconData?.gapDistance > 0 ? '' : '\u21A6'} ${H.distance(Math.abs(thisBeaconData?.gapDistance), {suffix: true})}${thisBeaconData?.gapDistance > 0 ? '\u21A4' : ''}`,
                                            x: 0,
                                            //y: -size * 0.75,
                                            y: -size * 2,
                                            //fontSize: (size / 3) * this.fontScale,
                                            fontSize: this.em(this.fontScale * 0.25),
                                            fontWeight: 'bold',
                                            textAlign: 'center',
                                            textVerticalAlign: 'middle',
                                            fill: thisBeaconData?.beaconColor || '#ffffff',
                                            //backgroundColor: '#333',
                                            borderColor: "lightGrey",
                                            borderWidth: 0,
                                            borderRadius: 4,
                                            padding: [2, 3],
                                            z2: Math.abs(thisBeaconData?.gapDistance) < 50 ? 150 : 100
                                        }
                                    } : isEmphasisRider ? {
                                        type: 'text',
                                        position: api.coord([distance, elevation]),
                                        rotation: Math.atan(visualGrade),
                                        style: {
                                            text: empText,
                                            //text: isEmphasisRider ? `${empRider?.nickName ? empRider.nickName : ad?.athlete?.firstName}\n${this.showDistanceGap && gapDistance ? H.distance(gapDistance, {suffix: true}) : ""}\n${this.showTimeGap && gap ? H.timer(gap, {long: true}) : ""}` : '',
                                            x: 0,
                                            //y: -size * 0.75,
                                            y: -size * 5,
                                            //fontSize: (size / 3) * this.fontScale,
                                            fontSize: this.em(this.fontScale * 0.2),
                                            fontWeight: 'bold',
                                            textAlign: 'center',
                                            textVerticalAlign: 'middle',
                                            fill: '#ffffff',
                                            //backgroundColor: '#333',
                                            borderColor: "lightGrey",
                                            borderWidth: isEmphasisRider ? 1 : 0,
                                            borderRadius: 4,
                                            padding: [2, 3],
                                            z: 100
                                        }
                                    } : {
                                        type: 'text'
                                    };
                    return {
                        type: 'group',
                        children: isGroup && this.colorPinsByCat && this.eventInfo?.cullingType === "CULLING_EVENT_ONLY" && pinPie ? [
                                    {
                                        type: "image",
                                        position: api.coord([distance, elevation]),
                                        style: {
                                            x: -size / 2,
                                            y: -size,
                                            width: size,
                                            height: size,
                                            image: pinPie
                                        }

                                    }, extraText
                            ] : [
                                    {
                                        type: 'path',
                                        shape: {
                                            pathData: isGroup ? groupPath : isBeacon ? beaconPath : this.pinPathData,
                                            x: -size / 2,
                                            y: -size,
                                            width: size,
                                            height: size
                                        },
                                        rotation: Math.atan(visualGrade),
                                        position: api.coord([distance, elevation]),
                                        style: {
                                            opacity: ghost ? 0.6 : 1,
                                            stroke: deemphasize ? '#0007' : '#000b',
                                            lineWidth: isWatching ? 1 : 0.5,
                                            fill: isWatching || isFollowing || isMarked || isTeamMate || isBeacon ? {
                                                type: 'linear',
                                                x: 0,
                                                y: 1,
                                                x2: 0,
                                                y2: 0,
                                                colorStops: [{
                                                    offset: 0,
                                                    color: '#ff0',
                                                }, {
                                                    offset: 0.5,
                                                    color: isWatching ? this.pinColor : isBeacon ? beaconColour : isTeamMate ? this.pinColorTeamMember : isMarked ? this.pinColorMarked : isFollowing ? this.pinColorFollowing : this.pinColor
                                                    //color: '#e03c',
                                                }],
                                            } : this.colorPinsByCat && catColor && !isGroup ? {
                                                type: 'radial',
                                                x: 0.5,
                                                y: 0.3,
                                                r: 1.68,
                                                colorStops: [/*{
                                                    offset: 0,
                                                    color: deemphasize ? '#fff5' : '#fffa',
                                                }, {
                                                    offset: 0.22,
                                                    color: deemphasize ? '#eee7' : '#eeed',
                                                }, */{
                                                    offset: 0.26,
                                                    color: Color.fromHex(catColor).alpha(deemphasize ? 0.7 : 0.9).toString(),
                                                }],
                                            } : '#fff7',//'#eeeb',
                                        }
                                    },
                                    extraText
                        ]
                    };
                },
                tooltip: {
                    trigger: 'item',
                    /*
                    formatter: params => {
                        const mark = this.marks.get(+params.name);
                        */
                       appendTo: document.body,
                    formatter: entry => {
                        const mark = this.marks.get(/*id*/ entry.data.name);
                        if (!mark) {
                            return;
                        }
                        const ad = Common.getAthleteDataCacheEntry(mark.athleteId, {maxAge: 1e9});
                        const name = ad?.athlete?.fLast || `ID: ${mark.athleteId}`;
                        //return `${name}, ${H.power(mark.state.power, {suffix: true})}`;
                        return this._tooltipFormat(
                            `${name}: ${H.power(mark.state.power, {suffix: true, html: true})}`);
                    }
                },
                data: [],
            }, ...seriesExtra]
        }, {replaceMerge: 'series'});
    }

    async renderAthleteStates(states, force) {
        if (this.watchingId == null || this._busy) {
            return;
        }
        this._busy = true;
        //force = this.fastUpdates;
        try {
            return await this._renderAthleteStates(states, force);
        } finally {
            this._busy = false;
        }
    }

    async _renderAthleteStates(states, force) {
        const watching = states.find(x => x.athleteId === this.watchingId);        
        if (!watching && (this.courseId == null || (!this.road && !this.route))) {
            return;
        } else if (watching) {
            if (watching.courseId !== this.courseId) {
                await this.setCourse(watching.courseId);
            }
            if (this.preferRoute) {
                const watchingData = Common.getAthleteDataCacheEntry(watching.athleteId);
                if (watchingData?.zenCustomRoute && (this.route?.routeId != 999999999 || this.zenCustomRouteTs != watchingData.zenCustomRoute.ts)) {
                    console.log("Setting custom route data")
                    await this.setRoute(999999999, {prelude: false})
                } else if (watching.eventSubgroupId) {
                    if (this.eventSubgroupId !== watching.eventSubgroupId) {
                        await this.setRoute(null, {eventSubgroupId: watching.eventSubgroupId});
                        //const segmentData = await this.setSegmentData();
                    }
                } else if (watching.routeId) {
                    const prelude = (watching.laps ||
                        (watching.routeDistance &&
                         watching.routeDistance / watching.routeEnd > 0.5)) ? 'weld' : 'leadin';
                    if (this.routeId !== watching.routeId ||
                        this.eventSubgroupId ||
                        this.routePrelude !== prelude) {
                        await this.setRoute(watching.routeId, {prelude});
                        //const segmentData = await this.setSegmentData();
                    }
                } else {                    
                    if (this.route?.routeId != 999999999) {
                        this.route = null;
                        this.routeId = null;
                    }
                }
            }
            if (!this.routeId && !this.zenCustomRoute) {
                if (!this.road || this.road.id !== watching.roadId ||
                    this._roadReverse !== watching.reverse) {
                    await this.setRoad(watching.roadId, watching.reverse);
                }
            }
        }
        const now = Date.now();
        for (const state of states) {
            if (!this.marks.has(state.athleteId)) {
                this.marks.set(state.athleteId, {
                    athleteId: state.athleteId,
                    state,
                    smoothGrade: Common.expWeightedAvg(10),
                });
            }
            const mark = this.marks.get(state.athleteId);
            mark.state = state;
            mark.lastSeen = now;
        }
        if (!force && now - this._lastRender < this.refresh) {
            clearTimeout(this._refreshTimeout);
            this._refreshTimeout = setTimeout(() => {
                requestAnimationFrame(() => this.renderAthleteStates([]));
            }, this.refresh - (now - this._lastRender));
            return;
        }
        if (!force && !Common.isVisible()) {
            cancelAnimationFrame(this._visAnimFrame);
            this._visAnimFrame = requestAnimationFrame(() => this.renderAthleteStates([]));
            return;
        }
        this._lastRender = now;
        if (!this._distances || this._distances.length < 2) {
            return;
        }
        if (states.length) {
            Common.idle().then(() => this._updateAthleteDetails(states.map(x => x.athleteId)));
        }
        const x1 = this.chart.convertToPixel({xAxisIndex: 0}, 0);
        const x2 = this.chart.convertToPixel({xAxisIndex: 0}, 1);
        const y1 = this.chart.convertToPixel({yAxisIndex: 0}, 0);
        const y2 = this.chart.convertToPixel({yAxisIndex: 0}, -1);
        const chartAspectRatio = (y2 - y1) / (x2 - x1);
        const marks = Array.from(this.marks.values());
        //console.log("marks", marks)
        //marks.sort((a, b) => a.athleteId === this.watchingId ? 1 : b.athleteId === this.watchingId ? -1 : 0);
        marks.sort((a, b) => 
            a.athleteId === this.watchingId ? 1 : 
            b.athleteId === this.watchingId ? -1 : 
            a.isBeacon || a.isMarked || a.isFollowing || a.isTeamMate ? 1 :
            b.isBeacon || b.isMarked || b.isFollowing || b.isTeamMate ? -1 :
            0
        );        
        const data = marks.map(mark => {
            let state = mark.state;
            //let ad = this.nearby?.find(x => x.athleteId === state.athleteId);            
            let ad;
            if (!ad) {
                //console.log("ad not found in nearby, checking cache", this.nearby?.length)
                ad = Common.getAthleteDataCacheEntry(state.athleteId);
            };
                        
            if (!ad) {
                //console.log("Missing ad, refreshing...")
                Common.getAthleteDataCached(state.athleteId).then(result => {
                    ad = result;
                })
            };
            
            let xIdxFloat = this.findMarkPosition(state);
            let ghost;
            if (xIdxFloat == null && mark.lastVisualState && now - mark.lastVisualTS < 5000) {
                xIdxFloat = this.findMarkPosition(mark.lastVisualState);
                state = mark.lastVisualState;
                ghost = true;
            }
            if (xIdxFloat == null || isNaN(xIdxFloat)) {
                return;
            }
            const xIdx = xIdxFloat | 0;
            const xRem = xIdxFloat % 1;
            let xCoord;
            let yCoord;
            let grade;
            if (xRem) {
                const dDelta = this._distances[xIdx + 1] - this._distances[xIdx];
                const eDelta = this._elevations[xIdx + 1] - this._elevations[xIdx];
                xCoord = this._distances[xIdx] + dDelta * xRem;
                yCoord = this._elevations[xIdx] + eDelta * xRem;
                grade = eDelta / dDelta;
            } else {
                xCoord = this._distances[xIdx];
                yCoord = this._elevations[xIdx];
                const lowerIdx = (xIdx < this._elevations.length - 1) ? xIdx : this._elevations.length - 2;
                grade = (this._elevations[lowerIdx + 1] - this._elevations[lowerIdx]) /
                        (this._distances[lowerIdx + 1] - this._distances[lowerIdx]);
            }
            if (isNaN(grade) || grade < -1 || grade > 1) {
                grade = state.grade;
            }
            const smoothGrade = mark.smoothGrade(grade);
            const maxExaggeration = 30;            
            const isGroup = state.isGroup;
            const visualGrade = this.disablePinTilt ? 0 : Math.min(chartAspectRatio, maxExaggeration) * smoothGrade * 0.5;
            const groupProportion = isGroup ? state.groupProportion : 0;
            const groupSize = isGroup ? state.groupSize : 0;
            const isWatching = state.athleteId === this.watchingId;
            if (isWatching && this.showTeamMembers) {
                if (state.athlete?.team) {
                    this.watchingTeam = state.athlete.team;
                } else {
                    this.watchingTeam = "";
                };
            };
            if (isWatching && this.showCurrentAltitude) {
                this.currentAltitude = parseInt(state.altitude);
            };
            
            const isMarked = this.showMarkedRiders && ad?.athlete?.marked && !isWatching;
            const isFollowing = this.showFollowing && ad?.athlete?.following && !isMarked;
            let isTeamMate = this.showTeamMembers && ad?.athlete?.team && ad?.athlete?.team === this.watchingTeam;            
            if (!isTeamMate && this.showTeamMembers && this.teamMemberFilter != "" && ad?.athlete) {
                isTeamMate = zen.isTeammate(ad, this.teamMemberFilter, "", {partial: true})                
            };
            const isPP = this.showRobopacers && !isWatching && ad?.athlete?.type === "PACER_BOT" && ad?.state?.sport === "cycling";
            const isLeaderSweep = this.showLeaderSweep && (ad?.eventLeader || ad?.eventSweeper);
            const isBeacon = isPP || isLeaderSweep;            
            const isEmphasisRider = this.emphasisRiders.some(x => x.athleteId === state.athleteId);
            const gap = ad?.gap;
            const gapDistance = ad?.gapDistance;
            const athleteId = state.athleteId;
            mark.xCoord = xCoord;            
            mark.isWatching = isWatching === true;
            mark.isMarked = isMarked === true;
            mark.isFollowing = isFollowing === true;
            mark.isTeamMate = isTeamMate === true;
            mark.isBeacon = isBeacon === true;
            mark.isEmphasisRider = isEmphasisRider === true;
            if (isLeaderSweep) {
                mark.isLeader = ad?.eventLeader === true;
                mark.isSweep = ad?.eventSweeper === true;
            }
            if (!this.showAllRiders) {
                if (isWatching && this.showMyPin ||
                    isTeamMate && this.showTeamMembers ||
                    isMarked && this.showMarkedRiders ||
                    isFollowing && this.showFollowing ||
                    isPP && this.showRobopacers ||
                    isLeaderSweep && this.showLeaderSweep
                ) {
                    //Show all riders is unchecked but one of the other criteria is met so carry on.
                } else {
                    return;
                }
            }
            let beaconData;
            let wkg;
            if (isPP) {
                wkg = state.power / ad?.athlete?.weight;                
                if (this.showRobopacers && !this.beaconSubs.find(x => x.athleteId == state.athleteId)) {
                    console.log("Found a beacon, subscribing to ", state.athleteId)
                    this.beaconSubs.push({
                        athleteId: state.athleteId,
                        ts: Date.now(),
                        data: {}
                    })
                    Common.subscribe("athlete/" + state.athleteId, beacon => {
                        const thisBeacon = this.beaconSubs.find(x => x.athleteId == beacon.athleteId)
                        thisBeacon.data = beacon;
                    })
                }                                
                beaconData = this.beaconSubs.find(x => x.athleteId == state.athleteId)
            };
            
            let category;
            let deemphasize;
            if (this.eventSubgroupId) {
                deemphasize = this.eventSubgroupId !== state.eventSubgroupId;
                if (state.eventSubgroupId) {
                    const sg = getSubgroupLazy(state.eventSubgroupId);                    
                    category = this.colorPinsByCat && this.eventInfo?.cullingType === "CULLING_EVENT_ONLY" && sg?.subgroupLabel;
                }
            } else if (this.routeId != null) {
                deemphasize = this.routeId !== state.routeId;
            }
            if (state !== mark.lastVisualState) {
                mark.lastVisualState = state;
                mark.lastVisualTS = now;
            }
            if (isWatching) {
                this._lastWatchingMeta = {
                    state,
                    ts: now,
                    xIdxFloat,
                };                
                this.watchingSpeedData.push({
                    speed: state.speed,
                    ts: now
                });
                while (this.watchingSpeedData.length && this.watchingSpeedData[0].ts < now - 15000) {
                    this.watchingSpeedData.shift();
                };
            
                //console.log("xCoord", xCoord)
                if (this.showNextSegment) {
                    this.setNextSegmentData(xCoord, state, ad);
                } else {
                    document.getElementById("nextSegmentDiv").innerHTML = "";
                }
                if (!this.manualZoom && this.zoomNextSegment && this.nextSegment != -1) {                    
                    const inSegment = (!this.nextSegment?.finishArchOnly && this.nextSegment?.name.includes("Finish"));
                    
                    if (this.nextSegment != -1 && !this.nextSegment.finishArchOnly && 
                        (
                            (xCoord > this.nextSegment.markLine - this.zoomNextSegmentApproach) || 
                            (inSegment && xCoord > this.nextSegment.markLine - this.nextSegment.segLength - this.zoomNextSegmentApproach) ||
                            !this.zoomSegmentOnlyWithinApproach
                        )
                    ) {
                        //if (!this.zoomedIn) {
                            let startValue;
                            let endValue;
                            if (inSegment) {
                                const start = this.nextSegment.markLine - this.nextSegment.segLength - this.zoomNextSegmentApproach;
                                const end = this.nextSegment.markLine;
                                startValue = this._distances.filter(x => x < start).at(-1);
                                endValue = this._distances.find(x => x > end + 100);                        
                            } else {
                                const start = this.nextSegment.markLine - this.zoomNextSegmentApproach;
                                const end = this.nextSegment.markLine + this.nextSegment.segLength;
                                startValue = this._distances.filter(x => x < start).at(-1);
                                endValue = this._distances.find(x => x > end + 100);                         
                            } 
                            if (startValue != this.zoomStart || endValue != this.zoomEnd) {
                                console.log("zooming into segment", startValue, this.zoomStart, endValue, this.zoomEnd)
                                this.zoomedSegment = true;
                                this.setZoom(startValue, endValue);
                            }
                            
                        //}
                    } else if (this.zoomedSegment) {
                        console.log("zooming out after segment")
                        this.zoomedSegment = false;
                        this.zoomOut();
                        
                    }
                    //debugger
                } else if (this.zoomedSegment) {
                    this.zoomedSegment = false;
                    this.zoomOut();
                    
                }
                if (!this.manualZoom && !this.zoomedSegment && this.singleLapView && state.eventSubgroupId) {
                    const sg = getSubgroupLazy(state.eventSubgroupId);
                    if (sg.laps > 1) {
                        const currentLap = state.laps;
                        if (this.zoomedLap != currentLap) {
                            const lapStart = currentLap === 0 ? this._distances[0] : sg.laps === currentLap + 1 ? this.lapOffsets.at(-1) : this.lapOffsets[currentLap];
                            const lapEnd = this.lapOffsets[currentLap + 1] || this._distances.at(-1);
                            //debugger
                            this.setZoom(lapStart, lapEnd);
                            this.zoomedLap = currentLap;
                        }
                        //debugger
                    }
                } else if (!this.manualZoom && !this.zoomedSegment && this.profileZoom) {                    
                    if (this.zoomRemainingRoute) {
                        const behindDistance = this.behindDistance || 500;
                        const startValue = xCoord - behindDistance;
                        const endValue = this._distances.at(-1);
                        this.setZoom(startValue, endValue);
                        
                    } else {
                        const behindDistance = this.behindDistance || 500;
                        const forwardDistance = this.forwardDistance || 3000;
                        const startValue = xCoord - behindDistance;
                        const endValue = xCoord + forwardDistance;
                        this.setZoom(startValue, endValue);                        
                    }
                } else {
                    if (this.zoomedIn && !this.zoomedSegment && !this.manualZoom && !this.zoomOverride) {
                        //console.log("zooming out due to no zoom options")
                        this.zoomOut();
                    }
                    //zoom out
                } 
                if (this.showLineAhead && this.route) {
                    this.setLineAhead(xCoord);
                } else if (this.lineAheadShown) {
                    this.setLineAhead(-1);
                }
                
                if (this.setAthleteSegmentData) {
                    this._setAthleteSegmentData(xCoord);
                }
            }
            return {
                name: state.athleteId,
                value: [
                    xCoord,
                    yCoord,
                    visualGrade,
                    isWatching,
                    deemphasize,
                    ghost,
                    category,
                    isTeamMate,
                    isMarked,
                    isFollowing,
                    isPP,
                    isBeacon,
                    isLeaderSweep,
                    wkg,
                    isGroup,
                    groupProportion,
                    groupSize,
                    isEmphasisRider,
                    athleteId,
                    gap,
                    gapDistance
                ]
            };
        }).filter(x => x);
        // echarts merge algo is quite broken.. must reset data.
        this.chart.setOption({series: {id: 'mark-points', data: []}});
        this.chart.setOption({series: {id: 'mark-points', data}});
        if (!this.showGroups) {
            for (const [athleteId, mark] of this.marks.entries()) {
                if (now - mark.lastSeen > 15000) {
                    this.marks.delete(athleteId);
                }
            }
        } else {                
            for (const [athleteId, mark] of this.marks.entries()) {                    
                if (mark.state.groupTS != this.groupTS) {
                    if (athleteId != this.watchingId) {
                        this.marks.delete(athleteId) // delete marks that aren't the watching pin and not the current timestamp                            
                    }
                }
            }
        }
    }

    
    findMarkPosition(state) {
        if (state.athleteId === this.watchingId && this.zenCustomRoute) {
            const rp = (state.roadTime - 5000) / 1e6;
            const varianceOptions = [5, 25, 50, 75, 100, 125, 150, 175, 200, 250, 300, 400, 500, 600, 700, 800, 900, 1000];
            let currentSection;
            const targetDistance = this.zenSpawnDistance ? this.zenSpawnDistance + state.eventDistance : state.eventDistance;
            for (let variance of varianceOptions) { 
                const findSection = this.route.sections.find(x => 
                    x.roadId === state.roadId &&
                    x.reverse === state.reverse &&
                    x.blockOffsetDistance - variance <= targetDistance &&
                    x.distance + x.blockOffsetDistance + variance >= targetDistance &&
                    x.start <= rp &&
                    x.end >= rp
                );                
                if (findSection) {
                    currentSection = findSection;                    
                    if (!this.zenCustomVariance) {
                        this.zenCustomVariance = variance;
                        console.log("Variance set to", variance)
                    } else if (variance > this.zenCustomVariance) {
                        this.zenCustomVariance = variance;
                        console.log("New maximum variance", variance)
                    }
                    break;
                }
            }
            if (!currentSection) {
                console.warn("No section found for state", state)
                return;
            }            
            const distFromSectionStart = currentSection.reverse ? 
                currentSection.roadCurvePath.distanceBetweenRoadPercents(rp, currentSection.end, 4e-2) / 100  : 
                currentSection.roadCurvePath.distanceBetweenRoadPercents(currentSection.start, rp, 4e-2) / 100;
            if (!this.zenSpawnDistance && currentSection.idx === 0) {
                this.zenSpawnDistance = distFromSectionStart;
                console.log("Setting zenSpawnDistance to", this.zenSpawnDistance)
            }
            //debugger
            const profileDistance = currentSection.blockOffsetDistance + distFromSectionStart;

            //const profileDistance = state.eventDistance;
            const nearIdx = Common.binarySearchClosest(this._distances, profileDistance);
            if (nearIdx === -1 || nearIdx == null) {
                return;
            }
            const diff = profileDistance - this._distances[nearIdx];
            let left;
            if (diff >= 0) {
                left = nearIdx;
            } else {
                left = nearIdx - 1;
            }
            return left + (profileDistance - this._distances[left]) / (this._distances[left + 1] - this._distances[left]);
        }
        if (this.routeId != null) {
            let profileDistance;
            if (state.routeId !== this.routeId) {
                // Not on our route but perhaps nearby..
                if (!this._lastWatchingMeta) {
                    return;
                }
                const ourIdx = this._lastWatchingMeta.xIdxFloat | 0;
                const startSectionIdx = this.route.curvePath.nodes[ourIdx]?.index;
                if (startSectionIdx == null) {
                    return;
                }
                const lws = this._lastWatchingMeta.state;
                let sectionMatch;
                // middle out search for matching road section...
                for (let i = 0; i <= this.route.sections.length / 2; i++) {
                    let leftIdx = startSectionIdx - i;
                    if (leftIdx < 0) {
                        leftIdx = this.route.sections.length + leftIdx;
                    }
                    const s = this.route.sections[leftIdx];
                    if (s.roadId === state.roadId && !s.reverse === !state.reverse &&
                        (!s.leadin || this.routePrelude === 'leadin') &&
                        (!s.weld || this.routePrelude === 'weld') &&
                        s.roadCurvePath.includesRoadTime(state.roadTime)) {
                        sectionMatch = s;
                        break;
                    }
                    if (i) {
                        const rightIdx = (startSectionIdx + i) % this.route.sections.length;
                        const s = this.route.sections[rightIdx];
                        if (s.roadId === state.roadId && !s.reverse === !state.reverse &&
                            (!s.leadin || this.routePrelude === 'leadin') &&
                            (!s.weld || this.routePrelude === 'weld') &&
                            s.roadCurvePath.includesRoadTime(state.roadTime)) {
                            sectionMatch = s;
                            break;
                        }
                    }
                }
                if (sectionMatch) {
                    const lapEntry = this.routeLaps[lws.laps] || this.routeLaps.at(-1);
                    const preludeDist = this.routePrelude === 'leadin' && lapEntry.index === 0 ?
                        this.route.meta.leadinDistance :
                        this.route.meta.weldDistance;
                    profileDistance = lapEntry.offsetDistance +
                        ((!sectionMatch.leadin && !sectionMatch.weld) ? preludeDist : 0) +
                        sectionMatch.blockOffsetDistance +
                        sectionMatch.roadCurvePath.distanceAtRoadTime(state.roadTime, 1/20) / 100;
                }                
            } else if (state.routeDistance != null) {
                // Adjust state.routeDistance prelude to match our visual prelude..
                // Easiest way to think of this is we calculate the distance remaining
                // in the lap and subtract that from our visual depection because the
                // lap finish line never changes but the start line can.
                const lapEntry = this.routeLaps[state.laps] || this.routeLaps.at(-1);
                const adjDist = lapEntry.distance - (state.routeEnd - state.routeDistance);
                profileDistance = lapEntry.offsetDistance + adjDist;
            }
            if (profileDistance == null || Number.isNaN(profileDistance)) {
                return;
            }
            const nearIdx = Common.binarySearchClosest(this._distances, profileDistance);
            if (nearIdx === -1 || nearIdx == null) {
                return;
            }
            const diff = profileDistance - this._distances[nearIdx];
            let left;
            if (diff >= 0) {
                left = nearIdx;
            } else {
                left = nearIdx - 1;
            }
            return left + (profileDistance - this._distances[left]) /
                           (this._distances[left + 1] - this._distances[left]);
        } else if (this.road && this.road.id === state.roadId && !!this._roadReverse === !!state.reverse) {
            const p = (state.roadTime - 5000) / 1e6;
            return this.road.curvePath.roadPercentToOffset(state.reverse ? 1 - p : p);
        }
    }

    onMarkEmphasisLabel(params) {
        if (!params || !params.data || !params.data.name) {
            return;
        }
        const mark = this.marks.get(params.data.name);
        if (!mark) {
            return;
        }
        const ad = Common.getAthleteDataCacheEntry(mark.athleteId);
        const name = ad?.athlete?.fLast || `ID: ${mark.athleteId}`;
        return `${name}, ${H.power(mark.state.power, {suffix: true})}`;
    }

    async _updateAthleteDetails(ids) {
        await Common.getAthletesDataCached(ids);
    }

    getChartData() {
        const chartData = [];
        const chartSeries = this.chart.getOption().series.filter(x => x.type === "line" && x.name != "Elevation");
        console.log("chartSeries", chartSeries)
        for (let series of chartSeries) {            
            chartData.push({
                name: series.name,
                start: series.data[0][0],
                end: series.data.at(-1)[0],
                distance: series.data.at(-1)[0] - series.data[0][0],
                objectDistance: series.data[0][2].distance
            })

        }
        console.log("chartData", chartData);
        return chartData;
    }
    setSegmentDataFromChart() {
        const chartMarkLines = this.chart.getOption().series[0].markLine.data.filter(x => Array.isArray(x) && x.some(y => y.id != "maxLine"));
        chartMarkLines.sort((a,b) => a[0].xAxis - b[0].xAxis);
        const allSegmentData = [];
        for (const line of chartMarkLines) {
            const lineData = line[0];
            if (lineData.id === "archLine") {
                allSegmentData.push({
                    name: lineData.segment.name + " Arch",
                    markLine: lineData.xAxis,
                    id: lineData.segment.id,
                    archId: lineData.segment.archId || 0,
                    finishArchOnly: true,
                    //lap: arch.lap
                })
            } else if (lineData.id === "segmentStart") {
                allSegmentData.push({
                    name: lineData.segment.segment.name,
                    markLine: lineData.xAxis,
                    id: lineData.segment.id,
                    archId: lineData.segment.segment.archId || 0,
                    segLength: lineData.segment.distance,
                    type: "start",
                    //lap: segment.lap
                });
            } else if (lineData.id === "segmentFinish") {
                allSegmentData.push({
                    name: lineData.segment.segment.name + " Finish",
                    markLine: lineData.xAxis,
                    id: lineData.segment.id,
                    archId: lineData.segment.segment.archId || 0,
                    segLength: lineData.segment.distance,
                    type: "finish",
                    //lap: segment.lap
                })
            }
        }
        this.zenSegmentData = allSegmentData;
        //debugger
    }
    async setSegmentData(prelude, {lapOffsets, segments, sectors, arches, laps}) {
        const allSegmentData = [];
        //debugger
        const courseSegments = await Common.rpc.getSegments(this.courseId);
        const routeArches = arches;
        const routeSegments = segments;
        const epsilon = 10;
        //figure out how to figure interludes in to calcs
        //debugger
        const leadinDistance = prelude === "leadin" ? this.route.meta.leadinDistance : prelude === "weld" ? this.route.meta.weldDistance : 0;
        const weldDistance = this.route?.meta.weldDistance || 0;
        //if (laps > 1) {
        //console.log("routeArches", ...arches, "routeSegments", segments)
        for (const arch of routeArches) {
            arch.lap = arch.lap ?? 0;
            if (arch.lap === 0) {
                arch.offset += leadinDistance
            } else {                
                const routeLap = this.routeLaps.find(x => x.lap === arch.lap);
                arch.offset += routeLap.offsetDistance;
                arch.offset += weldDistance;
            }
        };
        for (const segment of routeSegments) {
            segment.lap = segment.lap ?? 0;
            if (segment.lap === 0) {
                segment.offset += leadinDistance
            } else {
                const routeLap = this.routeLaps.find(x => x.lap === segment.lap);
                segment.offset += routeLap.offsetDistance;
                segment.offset += weldDistance
            }
        }
        
        for (const segment of routeSegments) {
            allSegmentData.push({
                name: segment.segment.name,
                markLine: segment.offset,
                id: segment.segment.id,
                archId: segment.segment.archId || 0,
                segLength: segment.distance,
                type: "start",
                lap: segment.lap
            },{
                name: segment.segment.name + " Finish",
                markLine: segment.offset + segment.distance,
                id: segment.segment.id,
                archId: segment.segment.archId || 0,
                segLength: segment.distance,
                type: "finish",
                lap: segment.lap
            });
            const segmentArchIdx = routeArches.findIndex(x => x.offset >= (segment.offset + segment.distance - epsilon) &&
                                                            x.offset <= segment.offset + segment.distance + epsilon);
            if (segmentArchIdx === -1) {
                console.warn("Did NOT find a matching arch for segment", segment, "in routeArches", routeArches)
                //debugger
            } else {
                routeArches.splice(segmentArchIdx, 1);
            }
        };
        for (const arch of routeArches) {
            allSegmentData.push({
                name: arch.segment.name + " Arch",
                markLine: arch.offset,
                id: arch.segment.id,
                archId: arch.segment.archId || 0,
                finishArchOnly: true,
                lap: arch.lap
            })
        }        
        allSegmentData.sort((a,b) => a.markLine - b.markLine);
        const sanitizedSegmentData = [];
        for (let i=1; i < allSegmentData.length; i++) {
            const thisSegment = allSegmentData[i];
            const prevSegment = allSegmentData[i - 1];
            if (thisSegment.id === prevSegment.id && parseInt(thisSegment.markLine) === parseInt(prevSegment.markLine) && thisSegment.lap === prevSegment.lap + 1) {
                console.warn("Skipping duplicates", thisSegment, prevSegment)
                continue; // skip duplicate marklines on laps
            };
            sanitizedSegmentData.push(prevSegment);
            if (i === allSegmentData.length - 1) {
                sanitizedSegmentData.push(thisSegment);
            }
        };
        
        this.zenSegmentData = sanitizedSegmentData;
        //console.log("sanitizedSegmentData", sanitizedSegmentData)
        return sanitizedSegmentData;
    }

    setNextSegmentData(xCoord, state, ad) {
        const nextSegmentDiv = document.getElementById('nextSegmentDiv');
        const nextSegmentIdx = this.zenSegmentData ? zen.getNextSegment(this.zenSegmentData, xCoord) : -1;
        const recentSpeed = (this.watchingSpeedData.reduce((sum, entry) => sum + entry.speed, 0)) / this.watchingSpeedData.length;
        const avgSpeed = recentSpeed || state.speed;
        //const avgSpeed = this.watchingData?.stats?.speed?.smooth[60] || state.speed;
        if (nextSegmentIdx === -1) {
            if (!this.route) {
                this.refresh = this.fastUpdates ? 200 : 1000;
                nextSegmentDiv.innerHTML = "";
                return;
            }
            
            const distFinish = this._distances.at(-1) - xCoord;
            
            this.refresh = this.fastUpdates ? 200 : distFinish < 1000 ? 200 : 1000;
            const precision = distFinish > 10000 ? 1 : distFinish <= 1000 ? 0 : 2;
            let distFinishOut = `${H.distance(distFinish, {suffix: true, html: true, precision: precision})}`
            if (this.estimateTimeToNext) {
                if (Date.now() - this.lastEstimatedTime > 1000) {
                    this.timeToFinish = distFinish / (avgSpeed / 3.6);
                    this.lastEstimatedTime = Date.now();
                }
                distFinishOut += `&nbsp;(~${H.timer(this.timeToFinish, {long: true})})`
                
            }
            nextSegmentDiv.innerHTML = `Finish: ${distFinishOut}`;            
            this.nextSegment = -1;
            return;
        }
        const nextSegment = this.zenSegmentData[nextSegmentIdx];
        this.nextSegment = nextSegment;
        this.nextSegmentIdx = nextSegmentIdx;
        const distToNextSegment = nextSegment.markLine - xCoord;
        
        this.refresh = this.fastUpdates ? 200 : distToNextSegment < 1000 ? 200 : 1000;
        const precision = distToNextSegment < 1000 ? 0 : distToNextSegment < 10000 ? 2 : 1
        const distToNextSegmentOut = `${H.distance(distToNextSegment, {suffix: true, html: true, precision: precision})}`;
        let nextSegmentOutput = `${nextSegment.finishArchOnly ? nextSegment.name.replace("Finish", "Arch") : nextSegment.name}: ${distToNextSegmentOut}`;
        if (this.estimateTimeToNext) {
            if (Date.now() - this.lastEstimatedTime > 1000) {
                this.timeToNextSegment = distToNextSegment / (avgSpeed / 3.6);
                this.lastEstimatedTime = Date.now();
            }
            nextSegmentOutput += `&nbsp;(~${H.timer(this.timeToNextSegment, {long: true})})`            
        }
        if (this.showNextSegmentFinish && nextSegment.type === "start") {
            const nextSegmentFinish = this.zenSegmentData[nextSegmentIdx + 1];
            const distToFinish = nextSegmentFinish.markLine - xCoord;
            const precision = distToFinish < 1000 ? 0 : distToFinish < 10000 ? 2 : 1
            const distToFinishOut = `${H.distance(distToFinish, {suffix: true, html: true, precision: precision})}`;
            nextSegmentOutput += ` / ${distToFinishOut}`
        }
        if (this.showNextPowerup && this.eventPowerups?.length > 0) {
            let puImgs = "";
            if (this.eventPowerups?.length === 1) {
                if (this.eventPowerups[0].type == "powerup_percent") {                                                
                    puImgs += "&nbsp;"
                    for (let key in this.eventPowerups[0].powerups) {
                        puImgs += `<img src="/pages/images/powerups/${key}.svg" class="puImg">`
                    }
                } else if (this.eventPowerups[0].type == "arch_powerup") {
                    const nextArchId = nextSegment.archId || 0;
                    puImgs += "&nbsp;"  
                    if (this.eventPowerups[0].powerups[nextArchId]) {
                        puImgs += `<img src="/pages/images/powerups/${this.eventPowerups[0].powerups[nextArchId]}.svg" class="puImg">`
                    } else {
                        puImgs += `
                            &nbsp<img src="/pages/images/powerups/LIGHTNESS.svg" class="puImg">
                            &nbsp<img src="/pages/images/powerups/DRAFTBOOST.svg" class="puImg">
                            &nbsp<img src="/pages/images/powerups/AERO.svg" class="puImg">
                        `
                        //puImgs += '&nbsp<img src="/pages/images/powerups/BONUS_XP_LIGHT.svg" class="puImg">'
                    }
                } else if (this.eventPowerups[0].type == "nopowerups") {
                    puImgs += '&nbsp<img src="/pages/images/powerups/BONUS_XP_LIGHT.svg" class="puImg">'
                } else if (this.eventPowerups[0].type == "standard") {
                    puImgs += '&nbsp;<img src="/pages/images/powerups/AERO.svg" class="puImg"><img src="/pages/images/powerups/LIGHTNESS.svg" class="puImg"><img src="/pages/images/powerups/DRAFTBOOST.svg" class="puImg">'
                } 
            } else {
                let foundPuInfo = false;
                const archConfig = this.eventPowerups?.find(x => x.type === "arch_powerup");
                const nextArchId = nextSegment.archId || 0;
                puImgs += "&nbsp;"  
                if (archConfig?.powerups[nextArchId]) {
                    puImgs += `<img src="/pages/images/powerups/${archConfig.powerups[nextArchId]}.svg" class="puImg">`
                    foundPuInfo = true;
                } /* else {
                    puImgs += '&nbsp<img src="./images/smallXP.png" class="puImg">'
                }*/
                if (!foundPuInfo) {
                    const powerupPercent = this.eventPowerups?.find(x => x.type === "powerup_percent");
                    puImgs += "&nbsp;"
                    for (let key in powerupPercent.powerups) {
                        puImgs += `<img src="/pages/images/powerups/${key}.svg" class="puImg">`
                        foundPuInfo = true;
                    }
                    if (!foundPuInfo) {
                        puImgs += '&nbsp<img src="/pages/images/powerups/BONUS_XP_LIGHT.svg" class="puImg">'
                    }
                } 

            }
            nextSegmentOutput += puImgs;
        }
        nextSegmentDiv.innerHTML = nextSegmentOutput;
    }

    _setAthleteSegmentData(xCoord) {        
        const nextSegmentIdx = zen.getNextSegment(this.zenSegmentData, xCoord);
        if (nextSegmentIdx === -1) {
            //const distFinish = parseInt(this._distances.at(-1) - xCoord);
            //this.refresh = distFinish < 1000 ? 333 : 1000;
            //const distFinishOut = distFinish < 1000 ? `${distFinish}m` : `${(distFinish / 1000).toFixed(2)}km`
            //nextSegmentDiv.innerHTML = `Finish: ${distFinishOut}`;
            return;
        }
        const nextSegment = this.zenSegmentData[nextSegmentIdx];
        const distToNextSegment = parseInt(nextSegment.markLine - xCoord);
        let nextSegmentDistanceToGo;
        let distancetoGoUnits;
        if (distToNextSegment < 1000) {
            nextSegmentDistanceToGo = distToNextSegment;
            distancetoGoUnits = "m";
        } else {
            nextSegmentDistanceToGo = (distToNextSegment / 1000).toFixed(2);
            distancetoGoUnits = "km";
        };
        
        const athleteSegmentData = {
            segmentData: {
                currentPosition: xCoord,
                routeSegments: this.zenSegmentData,
                nextSegment: {
                    name: nextSegment.name,
                    displayName: nextSegment.name,
                    distanceToGo: nextSegmentDistanceToGo,
                    distanceToGoUnits: distancetoGoUnits,
                    id: nextSegment.id
                }
            }
        };
        Common.rpc.updateAthleteData(this.watchingId, athleteSegmentData)
        //debugger
    };

    updateSegmentShading() {
        //const segmentShadingHeight = this.vRange * 0.02 + this._yAxisMin;
        let currentZoom = this.chart.getOption().dataZoom;
        const yZoomMin = currentZoom[1].startValue;
        const vRange = currentZoom[1].endValue - currentZoom[1].startValue;
        const segmentShading = this.chart.getOption().series
            .filter(s => s.type === 'line' && s.id?.startsWith('segment-'))
            .map(s => ({
                id: s.id,
                areaStyle: {
                    color: this.segmentShadingColor,
                    opacity: this.colorScheme != "sauce" ? (this.gradientOpacity + 0.1) : 0.4,
                    //opacity: this.colorScheme != "sauce" && this.segmentShading === "full"? (this.gradientOpacity + 0.1) : 0.4,
                    //opacity: this.gradientOpacity * 1.5
                },
                data: s.data.map(point => {
                    let segmentShadingHeight;
                    if (this.segmentShading === "full" || this.colorScheme === "sauce") {
                        segmentShadingHeight = this._elevations[Common.binarySearchClosest(this._distances, point[0])];
                    } else if (this.segmentShading === "both" || this.segmentShading === "bottom") {
                        //segmentShadingHeight = (this.vRange * 0.01 * this.shadingThickness) + this._yAxisMin;
                        segmentShadingHeight = Math.min((vRange * 0.01 * this.shadingThickness) + yZoomMin, this._elevations[Common.binarySearchClosest(this._distances, point[0])]);
                    } else {
                        segmentShadingHeight = -100;
                    }
                    point[1] = segmentShadingHeight
                    return point;
                })
            }));
            segmentShading.push({
                id: "elevation",
                lineStyle: {                    
                    width: this.colorScheme === "sauce" || this.segmentShading === "top" || this.segmentShading === "both" ? this.shadingThickness : 0
                },
            })
        this.chart.setOption({ series: segmentShading });        
    };

    updateMarklines() {        
        //fix line length when 1
        const yAxisOffset = this.yAxisMin;
        const minEl = Math.max(this._yMin + yAxisOffset, this._yMax);
        const vRange = minEl - this._yMin;
        //console.log("yAxisOffset", yAxisOffset, "minEl", minEl, "vRange", vRange)
        const allMarkLines = this.chart.getOption().series.find(x => x.id && x.id === "elevation");
        if (!allMarkLines.markLine) {
            return;
        }
        const maxLine = allMarkLines.markLine.data.filter(x => Array.isArray(x) && x.some(y => y.id && y.id === "maxLine"));
        const segmentLines = allMarkLines.markLine.data.filter(x => Array.isArray(x) && x.some(y => y.id?.startsWith("segment")));
        const archLines = allMarkLines.markLine.data.filter(x => Array.isArray(x) && x.some(y => y.id?.startsWith("arch")));
        const lapMarkers = allMarkLines.markLine.data.filter(x => Array.isArray(x) && x.some(y => y.id?.startsWith("lap")));
        if (maxLine) {
            const maxLineStart = maxLine[0][0];            
            maxLineStart.label.show = this.showElevationMaxLine ? true : false;
            maxLineStart.label.fontSize = this.em(this.fontScale * 0.4);
            maxLineStart.label.color = this.maxLineColor;
            maxLineStart.lineStyle.color = this.maxLineColor;
            maxLineStart.lineStyle.type = this.maxLineType;
            maxLineStart.lineStyle.width = this.showElevationMaxLine ? this.lineSize : 0;
            
        };
        if (segmentLines.length > 0) {
            for (const segment of segmentLines) {
                const y1 = this.chart.convertToPixel({ yAxisIndex: 0 }, segment[0].yAxis);
                const y2 = this.chart.convertToPixel({ yAxisIndex: 0 }, segment[1].yAxis);

                const width = Math.max(0, Math.abs(y2 - y1) - 10);
                for (let s of segment) {
                    if (s.label) {
                        s.label.width = width;                     
                    }                    
                }
                        
                for (const line of segment) {
                    if (line.id === "segmentStart") {                        
                        line.label.fontSize = this.em(this.fontScale * 0.25);
                        line.label.color = this.textColor;
                        line.label.show = this.showSegmentStart && this.segmentNamePosition === "start" ? true : false;
                        line.label.rotate = this.segmentTextDirection === "bottom" ? 90 : -90;
                        line.label.position =  this.segmentTextDirection === "bottom" ? 'insideEndTop' : 'insideEndBottom';
                        line.label.align =  this.segmentTextDirection === "bottom" ? 'right' : 'left';
                        line.label.overflow = this.longSegmentNames;
                        line.label.lineHeight =  this.fontScale * 12,
                        line.lineStyle.color = this.lineColor;
                        line.lineStyle.type = this.lineType;
                        line.lineStyle.width = this.showSegmentStart ? this.lineSize : 0;
                    } else if (line.id === "segmentStartSymbol") {
                        //const yAxisMinLine = Math.max((vRange * (this.lineLength / 100)), this._elevations[Common.binarySearchClosest(this._distances, line.xAxis)] + (vRange * ((this.lineLength / 100) * 0.5)));
                        const yAxisMinLine = Math.max((this._yAxisMax * (this.lineLength / 100)), this._elevations[Common.binarySearchClosest(this._distances, line.xAxis)] + (vRange * ((this.lineLength / 100) * 0.5)));
                        //console.log("minLine start", yAxisMinLine)
                        line.yAxis = yAxisMinLine > this._yAxisMax ? this._yAxisMax : yAxisMinLine;
                    } else if (line.id === "segmentFinish") {
                        line.label.fontSize = this.em(this.fontScale * 0.25);
                        line.label.color = this.textColor;
                        line.label.show = this.showSegmentFinish && this.segmentNamePosition === "finish" ? true : false;                        
                        line.label.rotate = this.segmentTextDirection === "bottom" ? 90 : -90;
                        line.label.position =  this.segmentTextDirection === "bottom" ? 'insideEndBottom' : 'insideEndTop';
                        line.label.align =  this.segmentTextDirection === "bottom" ? 'right' : 'left';
                        line.label.overflow = this.longSegmentNames;
                        line.label.lineHeight =  this.fontScale * 12,
                        line.lineStyle.color = this.lineColor;
                        line.lineStyle.type = this.lineTypeFinish;
                        line.lineStyle.width = this.showSegmentFinish ? this.lineSize : 0;
                    } else if (line.id === "segmentFinishSymbol") {
                        //const yAxisMinLine = Math.max((vRange * (this.lineLength / 100)), this._elevations[Common.binarySearchClosest(this._distances, line.xAxis)] + (vRange * ((this.lineLength / 100) * 0.5)));                    
                        const yAxisMinLine = Math.max((this._yAxisMax * (this.lineLength / 100)), this._elevations[Common.binarySearchClosest(this._distances, line.xAxis)] + (vRange * ((this.lineLength / 100) * 0.5)));                    
                        //console.log("minLine finish", yAxisMinLine)
                        line.yAxis = yAxisMinLine > this._yAxisMax ? this._yAxisMax : yAxisMinLine;
                        line.symbol = this.showSegmentFinish ? this.finishSymbol : 'none'
                    }
                    //debugger
                }
            }
            //debugger
        }
        if (archLines.length > 0) {
            for (const arch of archLines) {
                for (const line of arch) {
                    if (line.id === "archLine") {
                        line.lineStyle.width = this.showPowerupArches ? this.lineSize : 0;
                        line.lineStyle.color = this.lineColor;
                        line.lineStyle.type = this.lineTypeFinish;
                        line.symbol = 'none';
                    } else if (line.id === "archLineSymbol") {
                        const yAxisMinLine = Math.max((this._yAxisMax * (this.lineLength / 100)), this._elevations[Common.binarySearchClosest(this._distances, line.xAxis)] + (vRange * ((this.lineLength / 100) * 0.5)));
                        line.yAxis = yAxisMinLine > this._yAxisMax ? this._yAxisMax : yAxisMinLine;
                        line.symbol = this.showPowerupArches ? this.powerupArchSymbol : 'none';
                    }
                }
            }
            //debugger
        }
        if (lapMarkers.length > 0) {
            for (const lap of lapMarkers) {
                for (const line of lap) {
                    if (line.label) {
                        line.label.show = this.showLapMarker ? true : false;
                    }
                    if (line.lineStyle) {
                        line.lineStyle.width = this.showLapMarker ? 1 : 0;
                    }
                }
            }
        }
        //debugger
        this.chart.setOption({
            series: {
                id: 'elevation',                
                markLine: {
                    data: allMarkLines.markLine.data
                }
            }
        });
    }

    setFontScale() {
        let currentMarkLines = this.chart.getOption().series.find(x => x.id === "elevation");
        const currentMaxLine = currentMarkLines.markLine.data.flat().find(x => x.id === "maxLine");
        if (currentMaxLine) {
            currentMaxLine.label.fontSize = this.em(this.fontScale * 0.4);
            currentMaxLine.label.show = this.showElevationMaxLine ? true : false;
        }
        const currentSegmentLines = currentMarkLines.markLine.data.flat().filter(x => x.label?.show);
        const segmentLines = currentMarkLines.markLine.data.flat().filter(x => x.name === "segmentLine" || x.name === "archLine");
        this.segmentFontSize = this.em(this.fontScale * 0.25);
        const allSegmentLines = currentMarkLines.markLine.data.filter(x => Array.isArray(x) && x.some(y => y.label?.show));
        if (segmentLines.length > 0) {
            const yAxisOffset = this.yAxisMin;
            const minEl = Math.max(this._yMin + yAxisOffset, this._yMax);
            const vRange = minEl - this._yMin;
            for (let segment of segmentLines) {
                const yAxisMinLine = Math.max((vRange * (this.lineLength / 100)), this._elevations[Common.binarySearchClosest(this._distances, segment.xAxis)] + (vRange * ((this.lineLength / 100) * 0.5)))
                //debugger
                segment.yAxis = yAxisMinLine > this._yAxisMax ? this._yAxisMax : yAxisMinLine;
            }
        }
        for (let markLine of currentMarkLines.markLine.data) {
            if (Array.isArray(markLine)) {
                for (let line of markLine) {
                    //debugger
                    let width = this.lineSize;
                    let showLabel = true;
                    if (line.id === "maxLine") {
                        width = this.showElevationMaxLine ? this.lineSize : 0;
                        showLabel = this.showElevationMaxLine ? true : false;
                    } else if (line.id === "segmentStart") {
                        width = this.showSegmentStart? this.lineSize : 0;
                        showLabel = this.showSegmentStart && this.segmentNamePosition === "start" ? true: false;
                    } else if (line.id === "segmentFinish") {
                        width = this.showSegmentFinish ? this.lineSize : 0;
                        showLabel = this.showSegmentFinish && this.segmentNamePosition === "finish"  ? true: false;
                    } else if (line.id === "segmentFinishSymbol") {
                        line.symbol = this.showSegmentFinish ? this.finishSymbol : 'none'
                    } else if (line.id === "archLineSymbol" || line.id === "archLine") {
                        showLabel = false;
                        width = this.showPowerupArches ? this.lineSize : 0;
                        line.symbol = this.showPowerupArches ? this.powerupArchSymbol : 'none'
                    }
                    if (line.lineStyle) {
                        line.lineStyle.color = line.id === "maxLine" ? this.maxLineColor : this.lineColor;
                        line.lineStyle.type = line.id === "maxLine" ? this.maxLineType : line.id === "segmentFinish" ? this.lineTypeFinish : this.lineType;
                        line.lineStyle.width = width;
                        //line.lineStyle.width = line.id === "maxLine" ? this.showElevationMaxLine ? this.lineSize : 0 : this.lineSize;
                    }
                    if (line.label) {
                        line.label.color = line.id === "maxLine" ? this.maxLineColor : this.textColor;
                        line.label.show = showLabel
                    }
                }
            }
        }
        if (allSegmentLines.length > 0) {
            for (let segment of allSegmentLines) {
                const y1 = this.chart.convertToPixel({ yAxisIndex: 0 }, segment[0].yAxis);
                const y2 = this.chart.convertToPixel({ yAxisIndex: 0 }, segment[1].yAxis);

                const width = Math.max(0, Math.abs(y2 - y1) - 10);
                for (let s of segment) {
                    if (s.label) {
                        s.label.width = width;                     
                    }                    
                }
                //debugger
            }
            
        }
        if (currentMaxLine || currentSegmentLines.length > 0) {
            
            for (let segment of currentSegmentLines) {                
                segment.label.fontSize = this.segmentFontSize;
                //segment.label.width = this.segmentLabelWidth;
            };
            this.chart.setOption({
                series: {
                    id: 'elevation',
                    markLine: {
                        data: currentMarkLines.markLine.data
                    }
                }
            });
        }
        //debugger
    }

    setLineAhead(xCoord) {
        let currentMarkLines = this.chart.getOption().series.find(x => x.id === "elevation");
        const currentAheadLine = currentMarkLines.markLine.data.find(x => x.name === "aheadLine");
        if (xCoord === -1) {
            const newMarkLines = currentMarkLines.markLine.data.filter(x => x.name != "aheadLine");
            this.chart.setOption({
                series: {
                    id: 'elevation',
                    markLine: {
                        data: newMarkLines
                    }
                }
            });
            this.lineAheadShown = false;
            return;
        } else if (currentAheadLine) {                                    
            currentAheadLine.xAxis = xCoord + this.distanceAhead;
            currentAheadLine.lineStyle.type = this.aheadLineType;
            currentAheadLine.lineStyle.color = this.aheadLineColor;
            currentAheadLine.lineStyle.width = this.lineSize;
            currentAheadLine.label.color = this.aheadLineColor;
            currentAheadLine.label.formatter = `+${this.distanceAhead}m`;
            //currentAheadLine.label.formatter = `${H.distance(this.distanceAhead, {precision: this.distanceAhead < 1000 ? 0 : 1, suffix: true})}`;
            currentAheadLine.label.fontSize = this.em(this.fontScale * 0.3);
        } else {           
            let newAheadLine = {                                        
                xAxis: xCoord + this.distanceAhead,
                name: "aheadLine",
                lineStyle: {
                    width: this.lineSize,
                    type: this.aheadLineType,
                    color: this.aheadLineColor
                },
                label: {
                    show: true,
                    position: 'end',
                    formatter: `+${this.distanceAhead}m`,
                    //formatter: `${H.distance(this.distanceAhead, {precision: this.distanceAhead < 1000 ? 0 : 1, suffix: true})}`,
                    rotate: 0,
                    color: this.aheadLineColor,
                    fontSize: this.em(this.fontScale * 0.3)
                }
            }
            currentMarkLines.markLine.data.push(newAheadLine)                                    
        }
        //debugger
        this.chart.setOption({
            series: {
                id: 'elevation',
                markLine: {
                    data: currentMarkLines.markLine.data
                }
            }
        })
        this.lineAheadShown = true;

    }

    setZoom(startValue, endValue, overRide=false) { 
        if (this.manualZoom) {
            return;
        }
        this.chart.dispatchAction({
            type: 'dataZoom',
            dataZoomIndex: 0,
            startValue: startValue,
            endValue: endValue
        });
        this.zoomedIn = true;
        this.zoomStart = startValue;
        this.zoomEnd = endValue;
        if (overRide) {
            this.zoomOverride = true;
        }
        if (this.showXaxis) {
            this.setXAxis();
        }
        this.setYAxis();
    }
    setZoomY(minY, maxY) {        
        this.chart.dispatchAction({
            type: 'dataZoom',
            dataZoomIndex: 1,
            startValue: minY,
            endValue: maxY
        })
    }

    zoomOut() {
        this.chart.dispatchAction({
            type: 'dataZoom',
            start: 0,
            end: 100
        });
        this.zoomedIn = false;
        this.zoomStart = 0;
        this.zoomEnd = this._distances.at(-1);
        this.zoomedLap = null;
        document.getElementById("unZoom").classList.add("hidden")
        if (this.showXaxis) {
            this.setXAxis();
        }
        this.setYAxis();
    }
    setYAxisMinimum() {
        //this._yMax = Math.max(...this._elevations);
        //this._yMin = Math.min(...this._elevations);
        const yAxisOffset = this.yAxisMin;
        const minEl = Math.max(this._yMin + yAxisOffset, this._yMax);
        this.chart.setOption({
            yAxis: {
                id: "elevationY",
                min: this._yAxisMin,
                max: minEl,
            },
        })
        
    }
    setYAxis() {
        let currentZoom = this.chart.getOption().dataZoom;
        const visibleRange = this._elevations.slice(Common.binarySearchClosest(this._distances, currentZoom[0].startValue), Common.binarySearchClosest(this._distances, currentZoom[0].endValue));
        const visibleRangeDist = this._distances.slice(Common.binarySearchClosest(this._distances, currentZoom[0].startValue), Common.binarySearchClosest(this._distances, currentZoom[0].endValue));
        const maxVisibleEl = Math.max(...visibleRange);
        const minVisibleEl = Math.min(...visibleRange);
        const vRange = maxVisibleEl - minVisibleEl;
        const minEl = Math.max(this._yAxisMin, minVisibleEl - (Math.max(vRange * 0.1, 5)));
        const maxEl = Math.max(Math.min(this._yAxisMax, maxVisibleEl + (Math.max(vRange * 0.1, 5))), minEl + this.yAxisMin);        
        this.setZoomY(minEl, maxEl)
        currentZoom = this.chart.getOption().dataZoom;
        const allMarkLines = this.chart.getOption().series[0].markLine.data;
        //const visibleMarkLines = allMarkLines.filter(x => x.id !="maxLine" && x.some(y => y.xAxis > currentZoom[0].startValue && y.xAxis < currentZoom[0].endValue))
        const visibleMarkLines = allMarkLines.filter(x => Array.isArray(x) && x.some(y => y.id != "maxLine" && y.xAxis > currentZoom[0].startValue && y.xAxis < currentZoom[0].endValue))
        const yZoomMin = currentZoom[1].startValue;
        const yZoomMax = currentZoom[1].endValue;
        for (const line of visibleMarkLines) {
            const yAxisMinLine = Math.min(
                    Math.max(
                        (yZoomMax - yZoomMin) * (this.lineLength / 100) + yZoomMin,
                        this._elevations[Common.binarySearchClosest(this._distances, line[0].xAxis)] + (vRange * ((this.lineLength / 100) * 0.5))
                    ),
                    this._yAxisMax
            );
            //const yAxisMinLine = Math.max((vRange * (this.lineLength / 100)), this._elevations[Common.binarySearchClosest(this._distances, line[0].xAxis)] + (vRange * ((this.lineLength / 100) * 0.5)));
            //debugger            
            line[0].yAxis = yZoomMin;      
            line[1].yAxis = Math.min(yAxisMinLine, yZoomMax);
            //line[1].yAxis = Math.min(newYMin + lineHeight + adjustment, maxEl);
        }
        
        if (this.showElevationMaxLine) {
            const maxLine = allMarkLines.find(x => Array.isArray(x) && x.some(y => y.id === "maxLine"));
            const maxElIdx = visibleRange.indexOf(maxVisibleEl);
            const maxElDist = visibleRangeDist[maxElIdx];
            const relOffset = (maxElDist - visibleRangeDist[0]) / (visibleRangeDist.at(-1) - visibleRangeDist[0]);
            //const relOffset = (visibleRangeDist.at(-1) - visibleRangeDist[0])
            //console.log("relOffset", relOffset, maxElDist, visibleRangeDist.at(-1), visibleRangeDist[0])
            //console.log("relOffset", relOffset)
            const leftRight = visibleRangeDist.length / 2
            this.visibleMax = parseInt(maxVisibleEl);
            //debugger
            if (maxLine) {
                maxLine[0].yAxis = maxVisibleEl;
                //maxLine[0].xAxis = maxElDist;
                maxLine[1].yAxis = maxVisibleEl;
                let xAxisEnd;
                let xAxisStart;
                if (relOffset <= 0.5) {
                    if (relOffset >= 0.05) {
                        xAxisStart = maxElDist
                        xAxisEnd = currentZoom[0].startValue
                    } else {
                        xAxisStart = Math.max(maxElDist, currentZoom[0].startValue);
                        xAxisEnd = currentZoom[0].endValue
                    }
                } else if (relOffset > 0.95) {
                    xAxisStart = Math.min(maxElDist, currentZoom[0].endValue);
                    xAxisEnd = currentZoom[0].startValue
                } else {
                    xAxisStart = maxElDist
                    xAxisEnd = currentZoom[0].endValue
                }
                maxLine[0].xAxis = xAxisStart;
                maxLine[1].xAxis = xAxisEnd;
                //console.log("visible", currentZoom[0].startValue, currentZoom[0].endValue, "line start", maxLine[0].xAxis, "end", maxLine[1].xAxis, "relOffset", relOffset)
                //maxLine[1].xAxis = relOffset < 0.5 ? currentZoom[0].endValue : currentZoom[0].startValue;
                //maxLine[1].xAxis = maxElIdx > leftRight ? currentZoom[0].endValue : currentZoom[0].startValue;
            }
            //debugger
        }
        //debugger
        this.chart.setOption({
            series: {
                id: "elevation",
                markLine: {
                    data: allMarkLines
                }
            }
        })
        this.updateSegmentShading();
        //debugger
        
        
    }

    setXAxis() {
        if (this.showXaxis) {
            let interval;
            let tickMarks = [];
            const routeDistance = this._distances.at(-1);
            if (this.zoomedIn && !this.xAxisIncrements) {
                const visibleDistance = this.zoomEnd - this.zoomStart;                
                if (visibleDistance <= 15000) {
                    interval = 1000;
                } else if (visibleDistance <= 50000) {
                    interval = 5000;
                } else if (visibleDistance <= 100000) {
                    interval = 10000;
                } else {
                    interval = 20000;
                }
            } else if (!this.xAxisIncrements || this.xAxisIncrements * 1000 > routeDistance) {                        
                if (routeDistance <= 15000) {
                    interval = 1000;
                } else if (routeDistance <= 50000) {
                    interval = 5000;
                } else if (routeDistance <= 100000) {
                    interval = 10000;
                } else {
                    interval = 20000;
                }
            } else {
                interval = this.xAxisIncrements * 1000;
            }
            
            for (let i = interval; i <= routeDistance; i += interval) {
                tickMarks.push(i);
            }
            this.chart.setOption({
                xAxis: [{
                    show: true,
                    //interval: interval,
                    axisLabel: {
                        show: true,
                        lineHeight: 0,
                        margin: 15 + (this.fontScale * 3), // WTF??
                        customValues: tickMarks,
                        formatter: value => parseInt(value / 1000),
                        fontSize: this.em(this.fontScale * 0.3),
                        color: this.textColor
                    },
                    axisTick: {
                        show: true,
                        length: 10,
                        customValues: tickMarks,
                        lineStyle: {
                            width: 2,
                            color: this.lineColor
                        }                                
                    },
                    splitLine: {
                        show: false
                    },
                    axisLine: {
                        show: false,
                        onZero: false
                    }
                }],
                grid: [{
                    outerBoundsMode: 'auto',
                    //bottom: 25 * this.fontScale
                }]
            })
        } else {
            this.chart.setOption({
                xAxis: [{
                    show: false
                }],
                grid: [{
                    outerBoundsMode: 'auto',
                    bottom: 0
                }]
            })
        }
    }   

    setThemeColorStops(distances, grades) {
        if (!distances || !grades) {
            return;
        }
        let ranges;
        const customRanges = [];
        let currentScheme;
        if (this.colorScheme != "custom") {
            currentScheme = themeColorRanges.find(x => x.id === this.colorScheme);
        } else {
            //debugger
            const customScheme = this.customTheme ? JSON.parse(this.customTheme) : JSON.parse(Common.settingsStore.get("customTheme"));
            //debugger
            for (const r of customScheme) {
                const rgb = this.hexToRgb2(r.color)
                customRanges.push({
                    min: Number(r.min) / 100,
                    r: rgb.r,
                    g: rgb.g,
                    b: rgb.b
                });
                //debugger
            }
            //debugger
        }
        if (currentScheme) {
            ranges = currentScheme.ranges;
        } else if (this.colorScheme === "custom") {
            ranges = customRanges;
        } else {
            this.routeColorStops = distances.map((x, i) => {
                const steepness = Math.abs(grades[i] / 0.12);
                const color = Color.fromRGB(steepness, 0.4, 0.5 * steepness)
                    .lighten(-0.25)
                    .saturate(steepness - 0.33);
                return {
                    offset: x / (distances[distances.length - 1] - distances[0]),
                    color: color.toString(),
                };
            })
            return;
        };
        this.routeColorStops = distances.map((x, i) => {
            let grade = grades[i]; 
            if (grade < -0.17 || grade > 0.25) { // sometimes a grade is an erronous extreme, instead take the average of the two entries on either side and use that
                grade = i > 0 && i < distances.length ? (grades[i - 1] + grades[i + 1]) / 2 : grades[i];
            }                 
            let color = this.interpolateColor(grade, ranges)  
            return {
                offset: x / (distances[distances.length - 1] - distances[0]),
                color: color,
            };
        });
    }

    updateColorStops() {
        this.setThemeColorStops(this._distances, this._grades);
        if (this.colorScheme === "sauce") {
            this.chart.setOption({
                    visualMap: []
                },{
                    replaceMerge: ['visualMap']
                })
        }
        if (!this.visualMap) {
            return;
        }
        this.visualMap[0].pieces.forEach(v => v.color = this.hexToRgb(this.segmentShadingColor, (this.gradientOpacity * 1.5)));
        this.chart.setOption({
            visualMap: this.colorScheme != "sauce" && this.visualMap.length > 0 ? this.visualMap : [],
            series: [{                                
                id: 'elevation',
                lineStyle: {                
                    width: this.colorScheme === "sauce" || this.segmentShading === "top" || this.segmentShading === "both" ? 1.5 : 0
                },
                areaStyle: {                    
                    color:  {
                        colorStops: this.routeColorStops
                    }
                }
            }]
        })
    };

    interpolateColor(grade, ranges) {
    
        // Find the appropriate range
        let rangeIndex = 0;
        while (rangeIndex < ranges.length - 1 && grade >= ranges[rangeIndex + 1].min) {
            rangeIndex++;
        }

        // Perform linear interpolation
        const lowerRange = ranges[rangeIndex];
        const upperRange = ranges[rangeIndex + 1];

        const factor = (grade - lowerRange.min) / (upperRange.min - lowerRange.min);

        const r = Math.round(lowerRange.r + (upperRange.r - lowerRange.r) * factor);
        const g = Math.round(lowerRange.g + (upperRange.g - lowerRange.g) * factor);
        const b = Math.round(lowerRange.b + (upperRange.b - lowerRange.b) * factor);

        // Convert RGB to HSL
        const hslColor = this.rgbToHsl(r, g, b);

        return hslColor;
    }

    rgbToHsl(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;

        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;

        if (max == min) {
            h = s = 0; // achromatic
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r:
                    h = (g - b) / d + (g < b ? 6 : 0);
                    break;
                case g:
                    h = (b - r) / d + 2;
                    break;
                case b:
                    h = (r - g) / d + 4;
                    break;
            }
            h /= 6;
        }

        const hslString = `hsl(${Math.round(h * 360)}deg ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
        return hslString;
    }    
    
    hexToRgb(hexColor, opacity = 1) {
        const bigint = parseInt(hexColor.replace('#', ''), 16);
        const r = (bigint >> 16) & 255;
        const g = (bigint >> 8) & 255;
        const b = bigint & 255;

        return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }   
    hexToRgb2(hexColor, opacity = 1) {
        const bigint = parseInt(hexColor.replace('#', ''), 16);
        const r = (bigint >> 16) & 255;
        const g = (bigint >> 8) & 255;
        const b = bigint & 255;
        return {r: r, g: g, b: b}
        //return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    } 

    setMaxLine(distances, elevations, markLineData) {
        const distance = distances[elevations.indexOf(this._yMax)];
        const relOffset = distance / distances.at(-1);
        this.visibleMax = this._yMax;        
        markLineData.push([{
            id: 'maxLine',
            xAxis: distance,
            yAxis: this._yMax,
            emphasis: {disabled: true},
            lineStyle: {
                width: this.showElevationMaxLine ? this.em(0.04) : 0,
                color: this.maxLineColor
            },
            label: {
                show: this.showElevationMaxLine,
                opacity: 0.80,
                offset: [(relOffset> 0.5 ? -1 : 1) * this.em(0.05), this.em(-0.08)],
                fontSize: this.em(this.fontScale * 0.4),
                formatter: () => {
                    const parts = [];
                    if (this.showCurrentAltitude) {
                        parts.push(`${H.elevation(this.currentAltitude)}`);
                    }
                    if (this.zoomedIn) {
                        const includeSuffix = !this.showRouteMaxElevation;
                        const val = H.elevation(this.visibleMax, { suffix: includeSuffix });                        
                        parts.push(`${val}`);
                        if (this.showRouteMaxElevation) {
                            const val = H.elevation(this._yMax, { suffix: true });
                            parts.push(`${val}`);
                        }
                    } else {
                        const val = H.elevation(this._yMax, { suffix: true });
                        parts.push(`${val}`);
                    }
                    return parts.join(' / ');
                },
                position: 'insideEndTop',
                color: this.maxLineColor
            },
        }, {
            id: 'maxLine',
            xAxis: relOffset > 0.5 ? distances.at(-1) : 0,
            yAxis: this._yMax,
            lineStyle: {
                width: this.showElevationMaxLine ? this.em(0.04) : 0
            }
        }]);        
    }
    setOpacity(opacity) {
        this.chart.setOption({
            series: [{
                name: "Elevation", 
                areaStyle: {
                    opacity: opacity
                }
            }]
        });
        this.chart.setOption({
            series: this.chart.getOption().series.map((s, i) => ({
                ...(s.type === 'line' ? {
                    areaStyle: {
                        opacity: this.colorScheme != "sauce" ? (this.gradientOpacity + 0.1) : 0.4,
                        //opacity: opacity + 0.1
                    },
                    emphasis: {
                        areaStyle: {
                            opacity: this.colorScheme != "sauce" ? (this.gradientOpacity + 0.2) : 0.5,
                            //opacity: opacity + 0.2
                        }
                    }} : {}),
                id: s.id
            }))
        })
    }
    onZoom(zoomies) {
        //console.log("dataZoom", zoomies)
        if (zoomies.dataZoomIndex === 1) { // don't go into a recursion loop due to setting the Y zoom
            return;
        }
        this.setYAxis();
        return;
        /*
        if (!this.showElevationMaxLine) {
            return;
        };
        */
        const distStartIdx = Common.binarySearchClosest(this._distances, zoomies.startValue);
        const distEndIdx = Common.binarySearchClosest(this._distances, zoomies.endValue);
        const maxVisibleY = Math.max(...this._elevations.slice(distStartIdx, distEndIdx + 1));
        const minVisibleY = Math.min(...this._elevations.slice(distStartIdx, distEndIdx + 1));
        //if (maxVisibleY - minVisibleY > this.yAxisMin) {
        const yAxisOffset = this.yAxisMin;
        const minEl = Math.max(this._yMin + yAxisOffset, this._yMax);
        const vRange = maxVisibleY - minVisibleY;
        // Echarts bug requires floor/ceil to avoid missing markLines
        //this._yAxisMin = Math.floor(this._yMin - (vRange * 0.10));        
        //this._yAxisMax = Math.ceil(minEl + (vRange * 0.10));
        debugger
        /*
        if (minVisibleY - (vRange * 0.10) + this.yAxisMin < maxVisibleY + (vRange * 0.10) ) {
            this.chart.setOption({
                yAxis: [{
                    name: "",
                    max: maxVisibleY + (vRange * 0.10),
                    min: minVisibleY - (vRange * 0.10)
                }]
            })
            //console.log("setting yAxis to", minVisibleY + 5, "and", maxVisibleY + 5)
        } else {
            this.chart.setOption({
                yAxis: [{
                    name: "",
                    max: this._yAxisMax,
                    min: this._yAxisMin
                }]
            })
            //console.log("setting yAxis to max", this._yAxisMax, "and", this._yAxisMin)
            //debugger
        }
        */
        //debugger
    }
    showContextMenu(event, xAxisValue) {
        clearInterval(this.menuTimeout)
        this.clickedPoint = xAxisValue;
        this.menu.style.display = 'block';
        this.menu.style.left = `${event.event.clientX}px`;
        this.menu.style.top = `${event.event.clientY - 10}px`;
        this.menuTimeout = setTimeout(this.hideContextMenu, 5000);
    }

    hideContextMenu() {
        //debugger
        document.getElementById('chartContextMenu').style.display = 'none';
        clearInterval(this.menuTimeout);
        
    };
    splitEmphasisRiders(emphasisRiders) {
        if (!emphasisRiders || !this.showEmphasisRiders) {
            this.emphasisRiders = [];
            return [];
        };
        let result = [];
        const initSplit = emphasisRiders.split(",");
        for (let e of initSplit) {
            const eSplit = e.trim().split(' ');
            if (Number(eSplit[0])) {
                result.push({
                    athleteId: parseInt(eSplit[0]),
                    nickName: eSplit[1]?.replace("(", "").replace(")", "") || null
                })
            };
        };
        this.emphasisRiders = result;
    };
    setZoomMouseWheel() {
        this.chart.setOption({
            dataZoom: [{
                zoomOnMouseWheel: this.zoomOnMouseWheel
            }]
        })
    };
    setZoomClickAndDrag() {
        if (!this.zoomClickAndDrag) {
                this.chart.dispatchAction({
                type: 'takeGlobalCursor',
                key: 'brush',
                brushOption: {
                    brushType: false
                }
            });
        } else {
            this.chart.dispatchAction({
                type: 'takeGlobalCursor',
                key: 'brush',
                brushOption: {
                    brushType: 'lineX',
                    brushMode: 'single'
                }
            });
        }
    }
    setPuImgs(arch) {
        let puImgs = ""
        //debugger
        if (this.showPowerupArches && this.eventPowerups?.length > 0 && this.eventPowerups[0]?.type != "nopowerups") { 
            //debugger
            const archId = arch.segment.archId || 0;
            if (this.eventPowerups[0].type == "powerup_percent") {                                                
                puImgs += "&nbsp;"
                for (let key in this.eventPowerups[0].powerups) {
                    puImgs += `<img src="/pages/images/powerups/${key}.svg" class="puImg">`
                }
            } else if (this.eventPowerups[0].type == "arch_powerup" && this.eventPowerups[0].powerups[archId]) {
                puImgs += `<img src="/pages/images/powerups/${this.eventPowerups[0].powerups[archId]}.svg" class="puImg">`
            } else {
                puImgs += `<img src="/pages/images/powerups/LIGHTNESS.svg" class="puImg">
                    <img src="/pages/images/powerups/DRAFTBOOST.svg" class="puImg">
                    <img src="/pages/images/powerups/AERO.svg" class="puImg">
                `
            }
        } else if (this.showPowerupArches && this.eventPowerups?.length > 0 && this.eventPowerups[0]?.type === "nopowerups") {
            puImgs += '&nbsp<img src="/pages/images/powerups/BONUS_XP_LIGHT.svg" class="puImg">'
        }
        return puImgs;
    }
    getPinPie(group, colors, isWatching) {
        if (!colors) {
            colors = this.catColors
        }
        const TWO_PI = Math.PI * 2;
        const sgLabels = Object.create(null);
        let total = 0;

        for (const x of group.athletes) {
            const sg = getSubgroupLazy(x.state.eventSubgroupId);
            const label = sg?.subgroupLabel;
            if (label) {
                sgLabels[label] = (sgLabels[label] || 0) + 1;
                total++;
            }
        }

        if (!total) return null;

        this.piePinCtx.clearRect(0, 0, this.piePinSize, this.piePinSize);

        const cx = this.piePinSize / 2;
        const headRadius = this.piePinSize * 0.25;
        const headY = headRadius + 2;

        let startAngle = -Math.PI / 2;

        for (const cat of this.cats) {
            const count = sgLabels[cat];
            if (!count) continue;

            const angle = (count / total) * TWO_PI;

            this.piePinCtx.beginPath();
            this.piePinCtx.moveTo(cx, headY);
            this.piePinCtx.arc(cx, headY, headRadius, startAngle, startAngle + angle);
            this.piePinCtx.closePath();

            this.piePinCtx.fillStyle = colors[cat];
            this.piePinCtx.fill();

            startAngle += angle;
        }

        this.piePinCtx.beginPath();
        this.piePinCtx.arc(cx, headY, headRadius, 0, TWO_PI);
        this.piePinCtx.strokeStyle = '#333';
        this.piePinCtx.lineWidth = isWatching ? 2 : 1;
        this.piePinCtx.stroke();

        if (isWatching) {
            this.piePinCtx.beginPath();
            this.piePinCtx.arc(cx, headY, headRadius - 2, 0, TWO_PI);
            this.piePinCtx.strokeStyle = 'white';
            this.piePinCtx.lineWidth = 2;
            this.piePinCtx.stroke();
        }

        this.piePinCtx.beginPath();
        this.piePinCtx.moveTo(cx, headY + headRadius);
        this.piePinCtx.lineTo(cx, this.piePinSize - 2);
        this.piePinCtx.strokeStyle = '#333';
        this.piePinCtx.lineWidth = 1.5;
        this.piePinCtx.stroke();

        return `${this.piePinCanvas.toDataURL()}`;
    }
}
