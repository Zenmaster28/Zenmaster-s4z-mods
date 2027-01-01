import * as common from '/pages/src/common.mjs';
import * as zen from './segments-xCoord.mjs';
const doc = document.documentElement;
let customRouteIntersections = [];
let customRouteManifest = [];
let exitIntersections = [];
let settings = common.settingsStore.get();
const turnComands = {
    "Right": "turnRight",
    "Left": "turnLeft",
    "Straight": "goStraight"
}
let gcRefresh = Date.now() - 100000
let courseId;
let allIntersections;
let intersectionsById;
let inIntersection = false;
let courseRoads = [];
const worldList = await common.getWorldList(); 
let worldMeta;
let courseRoadsById;
let lastKnownIntersection;
let foundRouteIntersection = false;
let diagData = [];
let customRouteData;
let allCustomRouteIntersections;
let showCueSheet = settings.showCueSheet ?? true;
let cueSheetList;
let cueSheetItems;
let customRouteComplete = false;
let spawnDistance = 0;
let badManifestCounter = 0;
let possiblyLost = false;
let possiblyLostTs = Date.now();
const epsilon = 1e-3;
const varianceOptions = [0, 25, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
const currIntersectionDiv = document.getElementById("currentIntersection");
const cueSheetDiv = document.getElementById("chauffeurCueSheet");
const nextRoadIntersectionDiv = document.getElementById("nextRoadIntersection");
const diagDiv = document.getElementById("diag");
let showDiag = settings.showDiag ?? false;
if (showDiag) {
    diagDiv?.classList.remove('hidden')
} else {
    diagDiv?.classList.add('hidden');
};
let enableNavigation = true;
let gcEnabled = false;
const pauseBtn = document.getElementById("pauseBtn");
if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
        pauseBtn.classList.toggle("pressed");
        enableNavigation = !enableNavigation;
        const pausedDiv = document.getElementById("paused");
        pausedDiv.innerHTML = enableNavigation ? gcEnabled ? "" : "Automatic route navigation will not work until the Game Connection is enabled and connected!" : "Navigation paused!"
    });
}
let distanceToNextIntersection;
let nextOption;
let optionsText = "";
let lastScrollTime = Date.now() - 10000;
if (cueSheetDiv) {
    cueSheetDiv.addEventListener("wheel", () => {
        lastScrollTime = Date.now();
    });
    cueSheetDiv.addEventListener("touchstart", () => {
        lastScrollTime = Date.now();
    });
    cueSheetDiv.addEventListener("scroll", () => {
        lastScrollTime = Date.now();
    });
}
function updateConnStatus(s) {
    console.log("Updating game connection status", s)
    if (!s) {
        s = {connected: false, state: 'disabled'};
    }    
    const gcStatus = document.getElementById("gcStatus")
    const gcState = s.state == "connected" ? "&#x2705;" : s.state == "waiting" ? "waiting" : "&#x274C;"
    gcStatus.innerHTML = `Game connection: ${gcState}&nbsp; <div id="paused"></div>`
    if (s.state != "connected") {
        const pausedDiv = document.getElementById("paused");
        pausedDiv.innerHTML = "Automatic route navigation will not work until the Game Connection is enabled and connected!"
    } else {
        const pausedDiv = document.getElementById("paused");
        pausedDiv.innerHTML = enableNavigation ? "" : "Navigation paused!"
    };
    if (s.state === "connected") {
        gcEnabled = true;
    } else {
        gcEnabled = false;
    };
};
function changeFontScale() {
    const doc = document.documentElement;
    doc.style.setProperty('--font-scale', common.settingsStore.get('fontScale') || 1);  
};
function setBackground() {
    const {solidBackground, backgroundColor} = common.settingsStore.get();
    doc.classList.toggle('solid-background', !!solidBackground);
    if (solidBackground) {        
        doc.style.setProperty('--background-color', backgroundColor);
    } else {
        doc.style.removeProperty('--background-color');
    }
};
function setCueSheet() {
    const {showCueSheet} = common.settingsStore.get();
    if (showCueSheet) {
        cueSheetDiv.style.display = "block";
    } else {
        cueSheetDiv.style.display = "none";
    }
};

export async function main() {
    common.initInteractionListeners(); 
    doc.style.setProperty('--font-scale', common.settingsStore.get('fontScale') || 1); 
    updateConnStatus(await common.rpc.getGameConnectionStatus());
    const selfData = await common.rpc.getAthleteData('self'); 
    if (selfData && selfData.zenCustomRoute?.ts != customRouteManifest.ts) {
        console.log("Updating custom route intersections from watching data", selfData.zenCustomRoute);
        courseRoads = await zen.generateRoadData(selfData.zenCustomRoute.courseId);
        worldMeta = worldList.find(x => x.courseId == selfData.zenCustomRoute.courseId);
        allCustomRouteIntersections = zen.getManifestIntersections(selfData.zenCustomRoute.manifest, selfData.zenCustomRoute.courseId, courseRoads)
        console.log("allCustomRouteIntersections", allCustomRouteIntersections)
        //customRouteIntersections = allCustomRouteIntersections.filter(x => x.roadExit);
        customRouteIntersections = allCustomRouteIntersections;
        console.log("new customRouteIntersections", customRouteIntersections)
        exitIntersections = [];
        customRouteManifest = selfData.zenCustomRoute;
        worldMeta = worldList.find(x => x.courseId == selfData.zenCustomRoute.courseId);
        customRouteData = await zen.buildRouteData(selfData.zenCustomRoute, selfData.zenCustomRoute.courseId, courseRoads, worldMeta);
        customRouteData.manifestIntersections = [];
        let i = -1;        
        console.log("customrouteData.manifest", customRouteData.manifest)
        if (selfData.zenSpawnData?.ts === customRouteManifest.ts) {
            spawnDistance = selfData.zenSpawnData.spawnDistance ?? null;
            console.log("restoring spawnDistance from ad to ", spawnDistance)
        } else {
            spawnDistance = null;
        }
        customRouteIntersections = allCustomRouteIntersections;
        setCueSheet();
        const cueSheetListHtml = zen.generateCueSheet(allCustomRouteIntersections);
        cueSheetDiv.innerHTML = cueSheetListHtml;
        cueSheetList = document.getElementById("cueSheetUl");
        cueSheetItems = cueSheetList?.querySelectorAll("li");
        console.log("customRouteIntersections", customRouteIntersections)
        console.log("customrouteData", customRouteData)

    } else {
        nextRoadIntersectionDiv.innerHTML = "No custom route loaded."
    }
    common.subscribe('status', updateConnStatus, {source: 'gameConnection', persistent: true});
    common.subscribe('athlete/self', processWatching);
    common.settingsStore.addEventListener('changed', ev => {
            const changed = ev.data.changed; 
            settings = common.settingsStore.get()
            if (changed.has('fontScale')) {
                changeFontScale();
            };
            if (changed.has('solidBackground') || changed.has('backgroundColor')) {            
                setBackground();
            };
            if (changed.has('showCueSheet')) {
                showCueSheet = changed.get('showCueSheet');
                setCueSheet();
            };
            if (changed.has('showDiag')) {
                showDiag = changed.get('showDiag');
                if (showDiag) {
                    diagDiv.classList.remove('hidden')
                } else {
                    diagDiv.classList.add('hidden');
                };
            };
    })
}

function getDistanceToIntersection(watching, nextIntersection, rp, toEnd) {
    if (!nextIntersection) {
        return;
    }
    const thisRoad = courseRoads[watching.state.roadId];
    const reverse = watching.state.reverse;
    let target;
    if (toEnd) {
        target = reverse ? nextIntersection.m_roadTime1 : nextIntersection.m_roadTime2;
    } else {
        target = reverse ? nextIntersection.m_roadTime2 : nextIntersection.m_roadTime1;
    }
    const min = rp < target ? rp : target;
    const max = rp > target ? rp : target;
    let nextIntDistance;
    if (thisRoad.looped) {
        let crossLine = false;
        if (reverse) {
            let tempDist = 0;
            if (target > rp) {
                crossLine = true;
                tempDist = thisRoad.curvePath.distanceBetweenRoadPercents(0, rp, 4e-2) / 100;
                tempDist += thisRoad.curvePath.distanceBetweenRoadPercents(target, 1, 4e-2) / 100;
            }
            nextIntDistance = tempDist;
        } else {
            let tempDist = 0;
            if (target < rp) { //looped road and we have to cross 0/1 going forward
                crossLine = true
                tempDist = thisRoad.curvePath.distanceBetweenRoadPercents(rp, 1, 4e-2) / 100;
                tempDist += thisRoad.curvePath.distanceBetweenRoadPercents(0, target, 4e-2) / 100;
            }
            nextIntDistance = tempDist;
        }
        if (!crossLine) {
            nextIntDistance = thisRoad.curvePath.distanceBetweenRoadPercents(min, max, 4e-2) / 100;
        }
    } else {
        nextIntDistance = thisRoad.curvePath.distanceBetweenRoadPercents(min, max, 4e-2) / 100;
    }
    return parseInt(nextIntDistance);
}
function getNextRoadIntersection(rp, roadIntersections, reverse) {
    if (reverse) {
        roadIntersections.sort((a,b) => b.m_roadTime2 - a.m_roadTime2);
    } else {
        roadIntersections.sort((a,b) => a.m_roadTime1 - b.m_roadTime1);
    }    
    const ahead = reverse ? roadIntersections.filter(x => x.reverse.length > 0 && x.m_roadTime1 <= rp && x.reverseValidForCycling) : roadIntersections.filter(x => x.forward.length > 0 && x.m_roadTime2 >= rp && x.forwardValidForCycling);
    //console.log("ahead", ahead)
    //maybe someday skip intersections that only runners can choose
    if (ahead.length > 0) {
        return ahead[0];
    } else if (courseRoads[roadIntersections[0].m_roadId].looped) {
        return roadIntersections[0]; //we are on a looped road and after the last intersection before the 0/1 line, return the first intersection after that line
    } else {
        return null;
    }
};

async function setupCustomRoute(customRoute, courseId, courseRoads, worldMeta) {
    customRouteManifest = customRoute;
    allCustomRouteIntersections = zen.getManifestIntersections(customRouteManifest.manifest, courseId, courseRoads);   
    console.log("allCustomRouteIntersections", allCustomRouteIntersections) 
    customRouteData = await zen.buildRouteData(customRouteManifest, courseId, courseRoads, worldMeta);
    customRouteData.manifestIntersections = [];
    customRouteIntersections = allCustomRouteIntersections;
    console.log("customRouteData", customRouteData)
};

let _processWatchingBusy;
async function processWatching(watching) {
    if (_processWatchingBusy) {
        return;
    }
    _processWatchingBusy = true;
    try {
        return await _processWatchingv2.apply(this, arguments);
    } finally {
        _processWatchingBusy = false;
    }
}
async function _processWatchingv2(watching) {
    if (watching.state.courseId != courseId) {
        courseId = watching.state.courseId;
        courseRoads.length = 0;
    };
    if (courseRoads.length == 0) {
        courseRoads = await zen.generateRoadData(watching.state.courseId);
        worldMeta = worldList.find(x => x.courseId == watching.state.courseId);
    };
    if (watching.zenCustomRoute?.ts != customRouteManifest.ts) {
        courseRoads = await zen.generateRoadData(watching.zenCustomRoute.courseId);
        worldMeta = worldList.find(x => x.courseId == watching.zenCustomRoute.courseId);
        await setupCustomRoute(watching.zenCustomRoute, courseId, courseRoads, worldMeta);
        setCueSheet();
        const cueSheetListOutput = zen.generateCueSheet(allCustomRouteIntersections);
        cueSheetDiv.innerHTML = cueSheetListOutput;
        cueSheetList = document.getElementById("cueSheetUl");
        cueSheetItems = cueSheetList?.querySelectorAll("li");
        if (watching.zenSpawnData?.ts === customRouteManifest.ts) {
            spawnDistance = watching.zenSpawnData.spawnDistance ?? null;
            console.log("restoring spawnDistance from ad to ", spawnDistance)
        } else {
            spawnDistance = null;
        }
        customRouteComplete = false;
    };
    if (customRouteComplete) {
        return;
    };
    if (!customRouteData) {
        nextRoadIntersectionDiv.innerHTML = "No custom route loaded."
        return;
    }
    if (!spawnDistance) {
        //don't calc this if not at the start of the route
        //consider sending this back to athleteData entry in case of reload
        if (watching.state.eventDistance < 200 && watching.state.roadId == customRouteData.manifest[0].roadId) {
            const rp = (watching.state.roadTime - 5000) / 1e6;
            const manifestStart = watching.state.reverse ? customRouteData.manifest[0].end : customRouteData.manifest[0].start;
            const low = Math.min(rp, manifestStart);
            const high = Math.max(rp, manifestStart);
            const thisRoad = courseRoads[watching.state.roadId];
            spawnDistance = (thisRoad.curvePath.distanceBetweenRoadPercents(low, high, 4e-2) / 100) - watching.state.eventDistance;
            if (watching.state.reverse && rp > manifestStart) {
                spawnDistance = spawnDistance * -1;
            } else if (!watching.state.reverse && rp < manifestStart) {
                spawnDistance = spawnDistance * -1;
            }
            const adSpawnData = {
                zenSpawnData: {
                    ts: customRouteManifest.ts,
                    spawnDistance: spawnDistance
                }
            };
            await common.rpc.updateAthleteData("self", adSpawnData)
            console.log("rp", rp, "manifestStart", manifestStart, "spawnDistance", spawnDistance)
        } else {
            //check if found in athleteData
            spawnDistance = 0.1; // just so this doesn't constantly get triggered
        }
    };
    let manifestIdx = null;
    const rp = (watching.state.roadTime - 5000) / 1e6;
    const reverse = watching.state.reverse;
    const distanceTarget = watching.state.eventDistance + spawnDistance;    
    for (let variance of varianceOptions) {        
        manifestIdx = customRouteData.manifestDistances.find(x => (x.start - variance) <= distanceTarget && 
            (x.end + variance) >= distanceTarget && 
            x.roadId == watching.state.roadId && 
            x.reverse == watching.state.reverse && 
            (rp >= (Math.min(x.rpStart, x.rpEnd) - epsilon) && rp <= (Math.max(x.rpStart, x.rpEnd) + epsilon))
        ); 
        if (manifestIdx) {
            break;
        };
    };

    if (!manifestIdx) {
        if (!possiblyLost) {
            possiblyLostTs = Date.now(); //track the first instance of being possibly lost
            possiblyLost = true;
        } else if (Date.now() - possiblyLostTs > 2000) { //only show the warning if it's been more than 5s
            nextRoadIntersectionDiv.innerHTML = "";
            badManifestCounter++;
            currIntersectionDiv.classList.add('warning');
            currIntersectionDiv.innerHTML = `Uh-oh! We might be lost... ${badManifestCounter}`; 
        }
        return;        
    } else {
        /*
        diagData.push({
            diff: (distanceTarget - watching.state.eventDistance) - spawnDistance,
            distanceTarget: distanceTarget,
            eventDistance: watching.state.eventDistance,
            manifestIdx: manifestIdx,
            roadId: watching.state.roadId
        });
        */
        if (!manifestIdx.actualStart) {
            manifestIdx.actualStart = distanceTarget;
            manifestIdx.startDelta = manifestIdx.i > 0 ? distanceTarget - manifestIdx.start : 0;
            console.log(`manifestIdx: ${manifestIdx.i} delta: ${manifestIdx.startDelta} all: `, customRouteData.manifestDistances)
            //console.log("diagData", diagData);
            const diagOutput = `i: ${manifestIdx.i} &Delta;: ${parseInt(manifestIdx.startDelta)}`;
            diagDiv.innerHTML = diagOutput;
        }
        possiblyLost = false;
        currIntersectionDiv.classList.remove('warning');
        currIntersectionDiv.innerHTML = "";
    };    
    let i = 0;
    for (let int of allCustomRouteIntersections) {        
        if (int.idx < manifestIdx.i) {
            int.found = true;
            cueSheetItems[i].classList.add("complete");
        } else if (int.idx === manifestIdx.i) {
            if (reverse && rp < int.m_roadTime1 || !reverse && rp > int.m_roadTime2) {
                int.found = true;
                cueSheetItems[i].classList.add("complete");
            } else {
                int.found = false;
                cueSheetItems[i].classList.remove("complete");
            };        
        } else {
            int.found = false;
            cueSheetItems[i].classList.remove("complete");
        }
        i++;
    };
    let currentIntersection;
    let validIntersection = false;
    const roadIntersections = courseRoads[watching.state.roadId];
    for (let int of roadIntersections.intersections) {
        if (watching.state.reverse && !int.reverseValidForCycling || !watching.state.reverse && !int.forwardValidForCycling) {
            continue;
        } 
        //m_roadTime1 is almost always less than m_roadTime2 but not always
        const t1 = int.m_roadTime1;
        const t2 = int.m_roadTime2;
        const low = t1 < t2 ? t1 : t2;
        const high = t1 > t2 ? t1 : t2;

        if (rp >= low && rp <= high) {
            currentIntersection = int;
            break;
        }
    };
    if (!currentIntersection) {
        //not in an intersection
        inIntersection = false;
        validIntersection = false;
        //return;
    } else {
        validIntersection = watching.state.reverse ? currentIntersection.reverse.length > 0 : currentIntersection.forward.length > 0;
    };
    const nextRouteIntersection = customRouteIntersections.find(int => !int.found);
    //check if at the end of the route
    if (validIntersection) {
        let options;
        let direction = watching.state.turning ? watching.state.turning : "Straight";
        options = watching.state.reverse ? currentIntersection.reverse : currentIntersection.forward;

        if (options.length > 1) {            
            if (nextRouteIntersection && currentIntersection.m_markerId == nextRouteIntersection.m_markerId && nextRouteIntersection.idx == manifestIdx.i) {
                //found the next intersection on the route                
                const turnDir = nextRouteIntersection.option.alt == 263 ? "Left" : nextRouteIntersection.option.alt == 262 ? "Right" : "Straight"                
                if (enableNavigation && turnDir.toLowerCase() != direction.toLowerCase()) {
                    console.log("Turning ", turnDir)
                    await common.rpc[turnComands[turnDir]]([]);
                };
            } else {
                let intOptions = [];
                if (watching.state.reverse) {
                    intOptions = currentIntersection.reverse;
                } else {
                    intOptions = currentIntersection.forward;
                }
                const thisRoadOption = intOptions.find(opt => opt.option.road == watching.state.roadId);
                
                const turnDir = thisRoadOption?.option.alt == 263 ? "Left" : thisRoadOption?.option.alt == 262 ? "Right" : "Straight"
                if (enableNavigation && turnDir.toLowerCase() != direction.toLowerCase()) {
                    console.log("Turning ", turnDir)
                    await common.rpc[turnComands[turnDir]]([]);
                };
                
            };
        };
    };
    const nextRoadIntersection = getNextRoadIntersection(rp, roadIntersections.intersections, reverse)
    optionsText = "";
    if (nextRoadIntersection) {
        if (nextRoadIntersection.m_markerId === nextRouteIntersection?.m_markerId && (nextRouteIntersection.idx === manifestIdx.i || nextRouteIntersection.idx === manifestIdx.i + 1)) {
            //get distance to option exit
            distanceToNextIntersection = getDistanceToIntersection(watching, nextRoadIntersection, rp, true);
            nextOption = nextRouteIntersection.option;
        } else {
            //get distance to option that stays on this road
            distanceToNextIntersection = getDistanceToIntersection(watching, nextRoadIntersection, rp, true);
            if (reverse) {
                if (nextRoadIntersection.reverse.length > 1) {
                    nextOption = nextRoadIntersection.reverse.find(x => x.option.road === watching.state.roadId);
                    if (nextOption) {
                        nextOption = nextOption.option;
                    };
                } else {
                    nextOption = nextRoadIntersection.reverse[0];
                    if (nextOption) {
                        nextOption = nextOption.option;
                    };
                };
            } else {
                if (nextRoadIntersection.forward.length > 1) {
                    nextOption = nextRoadIntersection.forward.find(x => x.option.road === watching.state.roadId);
                    if (nextOption) {
                        nextOption = nextOption.option;
                    };
                } else {
                    nextOption = nextRoadIntersection.forward[0];
                    if (nextOption) {
                        nextOption = nextOption.option;
                    };
                };
            };
        };
        const options = reverse ? nextRoadIntersection.reverse : nextRoadIntersection.forward;
        const left = options.find(opt => opt.option.alt == 263);
        const straight = options.find(opt => opt.option.alt == 265);
        const right = options.find(opt => opt.option.alt == 262);
        if (left) {
            let optClass = "";
            if (nextOption?.alt == 263) {
                optClass = "nextOption";
            }
            optionsText += `<div class="${optClass}"<font size='+2'>&#x21B0;</font> ${left.option?.turnText}</div>`;
        };
        if (straight) {
            let optClass = "";
            if (nextOption?.alt == 265) {
                optClass = "nextOption";
            }
            optionsText += `<div class="${optClass}"<font size='+2'>&#x2191;</font> ${straight.option?.turnText}</div>`;
        };
        if (right) {
            let optClass = "";
            if (nextOption?.alt == 262) {
                optClass = "nextOption";
            }
            optionsText += `<div class="${optClass}"<font size='+2'>&#x21B1;</font> ${right.option?.turnText}</div>`;
        };
        if (!nextRouteIntersection && manifestIdx.roadId === customRouteData.manifest.at(-1).roadId) {
            //no more intersections on the route and we are on the last roadId of the route.
            const lastRoad = courseRoads[manifestIdx.roadId];
            const lastManifest = customRouteData.manifest.at(-1);
            const targetRp = lastManifest.reverse ? lastManifest.start : lastManifest.end;
            let min;
            let max;
            if (targetRp < rp) {
                min = targetRp;
                max = rp;
            } else {
                min = rp;
                max = targetRp;
            }
            const distanceToFinish = parseInt(lastRoad.curvePath.distanceBetweenRoadPercents(min, max, 4e-2) / 100);
            //const distanceToFinish = parseInt(customRouteData.distances.at(-1) - watching.state.eventDistance);
            if ((lastManifest.reverse && rp <= targetRp) || (!lastManifest.reverse && rp >= targetRp)) {                
                customRouteComplete = true;
                nextRoadIntersectionDiv.innerHTML = "Route complete.";
            } else if (distanceToFinish <= distanceToNextIntersection) {
                let routeFinish = `Finish: `;
                if (distanceToFinish >= 1000) {
                    routeFinish += `${(distanceToFinish / 1000).toFixed(2)}km`
                } else if (distanceToFinish > 0) {
                    routeFinish += `${distanceToFinish}m`;
                } else {
                    routeFinish = "Route complete."
                    customRouteComplete = true;
                }
                nextRoadIntersectionDiv.innerHTML = routeFinish;
                if (showCueSheet) {
                    nextRoadIntersectionDiv.innerHTML += "<hr class='hrSep'>";
                };
                nextOption = null;
            }
        };
    };
    if (nextOption) {
        nextRoadIntersectionDiv.innerHTML = optionsText;
        if (showCueSheet) {
            nextRoadIntersectionDiv.innerHTML += "<hr class='hrSep'>";
        }
        const nextOptionDiv = document.querySelector('.nextOption');
        if (nextOptionDiv) {
            const distanceOutput = distanceToNextIntersection < 1000 ? ` (${distanceToNextIntersection}m)` : ` (${parseFloat(distanceToNextIntersection / 1000).toFixed(2)}km)`
            nextOptionDiv.innerHTML += distanceOutput;
        }
    };
    const completed = cueSheetDiv.querySelectorAll("ol li.complete");
    if (completed.length > 0) {
        const lastComplete = completed[completed.length - 2];
        if (lastComplete && (Date.now() - lastScrollTime > 5000)) {
            lastComplete.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    }
    //debugger
};

export async function settingsMain() {
    common.initInteractionListeners();
    (await common.initSettingsForm('form'))();
}
