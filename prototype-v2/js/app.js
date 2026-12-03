(function () {
  "use strict";

  var C = window.RC_CONTENT;
  var OUTLINE = window.RC_OUTLINE;

  // ---------- Data ----------
  var regionsById = indexBy(C.regions);
  var programsById = indexBy(C.programs);
  var storiesById = {};
  C.stories.forEach(function (s) { storiesById[s.community] = s; });

  // Real works where the sample data has them; otherwise two or three placeholder works picked from the id, so every
  // community shows something completed or planned (client edit). Placeholders until HP supplies the real works.
  function worksFor(id) {
    var own = C.works.filter(function (w) { return w.community === id; });
    if (!own.length) {
      var sum = 0;
      for (var i = 0; i < id.length; i++) sum += id.charCodeAt(i);
      var pool = C.placeholderWorks, n = 2 + (sum % 2);
      for (var j = 0; j < n; j++) own.push(Object.assign({ community: id }, pool[(sum + j * 2) % pool.length]));
    }
    // Every community starts with the same completed first visit (client edit).
    return [Object.assign({ community: id }, C.firstVisit)].concat(own);
  }

  var communities = window.RC_COMMUNITIES.map(function (c) {
    var p = window.projectWA(c.lat, c.lng);
    return Object.assign({}, c, {
      x: p.x,
      y: p.y,
      story: storiesById[c.id] || null,
      // A story can add names the spreadsheet doesn't have (e.g. Cockatoo Springs is also Ngunulum).
      otherNames: c.otherNames.concat((storiesById[c.id] && storiesById[c.id].otherNames) || []),
      works: worksFor(c.id),
    });
  });
  var byId = indexBy(communities);

  // ---------- State ----------
  var state = {
    view: "home",          // home | filters | profile
    selected: null,
    query: "",
    resultsOpen: false, // whether the search results dropdown is showing
    filters: { region: new Set(), rsp: new Set(), program: new Set(), type: new Set(), status: new Set() },
    openGroups: {},        // which filter groups are expanded (they start folded up)
    expanded: false,       // mobile sheet
  };

  var el = {
    panel: document.getElementById("panel"),
    body: document.getElementById("panel-body"),
    map: document.getElementById("map"),
    viewport: document.getElementById("map-viewport"),
    stage: document.getElementById("map-stage"),
    markers: document.getElementById("markers"),
    toast: document.getElementById("toast"),
  };

  // ---------- Helpers ----------
  function indexBy(list) {
    var out = {};
    list.forEach(function (item) { out[item.id] = item; });
    return out;
  }
  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function icon(name, cls) {
    return '<svg class="icon ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  }
  function isMobile() { return window.matchMedia("(max-width: 900px)").matches; }
  function displayName(c) {
    return c.otherNames.length ? c.name + " (" + c.otherNames[0] + ")" : c.name;
  }
  function distanceKm(a, b) {
    var R = 6371, toRad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toRad, dLng = (b.lng - a.lng) * toRad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function toast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { el.toast.hidden = true; }, 2400);
  }

  // ---------- Filtering ----------
  function activeFilterCount() {
    var f = state.filters;
    return f.region.size + f.rsp.size + f.program.size + f.type.size + f.status.size;
  }
  function matches(c) {
    var f = state.filters;
    if (f.region.size && !f.region.has(c.region)) return false;
    if (f.rsp.size && !f.rsp.has(C.rsps[c.region])) return false;
    if (!f.program.size && !f.type.size && !f.status.size) return true;
    return c.works.some(function (w) {
      return (!f.program.size || f.program.has(w.program)) &&
        (!f.type.size || f.type.has(w.type)) &&
        (!f.status.size || f.status.has(w.status));
    });
  }
  function matchingCount() { return communities.filter(matches).length; }

  function search(query) {
    var q = query.trim().toLowerCase();
    if (!q) return [];
    return communities.filter(function (c) {
      return [c.name].concat(c.otherNames, regionsById[c.region].name)
        .some(function (n) { return n.toLowerCase().indexOf(q) !== -1; });
    }).sort(function (a, b) {
      return (b.name.toLowerCase().indexOf(q) === 0) - (a.name.toLowerCase().indexOf(q) === 0);
    }).slice(0, 8);
  }

  // ---------- Map: view transform ----------
  // The outline lives in a 600 x 820 space; view.k is pixels per unit and view.x / view.y the offset.
  var view = { k: 1, x: 0, y: 0 };
  var baseK = 1;
  // Relative to the whole-state view. Deep enough to pull apart the closest communities (Embulgun and
  // Munget are about 700 m apart); there is no street basemap, so this never shows anything finer.
  var MAX_ZOOM = 80;
  // Names start showing two zoom-button presses (1.6 x each) earlier than in version 1, which used 3.5 (client edit).
  var LABEL_ZOOM = 1.4;
  var CLUSTER_RADIUS = 34;
  var STORY_SOLO_ZOOM = 2.5;

  function mapSize() {
    return { w: el.viewport.clientWidth, h: el.viewport.clientHeight };
  }
  // The part of the map not covered by the mobile bottom sheet.
  function visibleArea() {
    var s = mapSize();
    if (!isMobile()) return { x: 0, y: 0, w: s.w, h: s.h };
    // Matches the sheet heights in styles.css.
    var sheet = state.view === "profile" ? 0.71 : 0.4;
    return { x: 0, y: 0, w: s.w, h: Math.max(160, s.h * (1 - sheet)) };
  }
  // The opening, whole-of-WA view. Pass animate to glide there (e.g. when a profile is closed).
  function fitState(animate) {
    var a = visibleArea();
    var pad = isMobile() ? 24 : 40;
    baseK = Math.min((a.w - pad * 2) / OUTLINE.width, (a.h - pad * 2) / OUTLINE.height);
    var target = { k: baseK, x: a.x + (a.w - OUTLINE.width * baseK) / 2, y: a.y + (a.h - OUTLINE.height * baseK) / 2 };
    moveTo(target, animate);
  }
  function zoomLevel() { return view.k / baseK; }
  function clampView() {
    var s = mapSize();
    var margin = 80;
    var w = OUTLINE.width * view.k, h = OUTLINE.height * view.k;
    view.x = Math.min(s.w - margin, Math.max(margin - w, view.x));
    view.y = Math.min(s.h - margin, Math.max(margin - h, view.y));
  }
  function zoomAt(factor, px, py) {
    var next = Math.min(baseK * MAX_ZOOM, Math.max(baseK * 0.8, view.k * factor));
    factor = next / view.k;
    view.x = px - (px - view.x) * factor;
    view.y = py - (py - view.y) * factor;
    view.k = next;
    applyView();
  }
  // Smooth zoom for the wheel and the +/- buttons (client edit: it jerked): each press or wheel notch moves a goal, and the view
  // eases toward it over about a quarter of a second, keeping the point under the cursor (or the map's centre) fixed. Zoom is
  // multiplicative, so the easing is too. Goals add up, so quick repeats glide on rather than restart. Pinching still tracks the fingers.
  var zoomGoal = null, zoomRaf = 0;
  function zoomSmooth(factor, px, py) {
    var base = zoomGoal ? zoomGoal.k : view.k;
    var k = Math.min(baseK * MAX_ZOOM, Math.max(baseK * 0.8, base * factor));
    zoomGoal = { k: k, px: px, py: py };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      zoomAt(k / view.k, px, py);
      zoomGoal = null;
      return;
    }
    if (zoomRaf) return;
    var last = null;
    function step(t) {
      if (!zoomGoal) { zoomRaf = 0; return; }
      var dt = last === null ? 16 : Math.min(50, t - last);
      last = t;
      var next = view.k * Math.pow(zoomGoal.k / view.k, 1 - Math.exp(-dt / 85));
      if (Math.abs(Math.log(zoomGoal.k / next)) < 0.002) next = zoomGoal.k;
      zoomAt(next / view.k, zoomGoal.px, zoomGoal.py);
      if (next === zoomGoal.k) { zoomGoal = null; zoomRaf = 0; return; }
      zoomRaf = requestAnimationFrame(step);
    }
    zoomRaf = requestAnimationFrame(step);
  }
  // Centre a point (in outline units) in the visible part of the map, at a given zoom level.
  function centreOn(ux, uy, zoom, animate) {
    var a = visibleArea();
    var target = {
      k: baseK * Math.min(MAX_ZOOM, zoom),
      x: 0, y: 0,
    };
    target.x = a.x + a.w / 2 - ux * target.k;
    target.y = a.y + a.h / 2 - uy * target.k;
    moveTo(target, animate);
  }
  function moveTo(target, animate) {
    zoomGoal = null; // a glide (cluster click, opening a profile) replaces any smooth zoom in progress
    if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      Object.assign(view, target);
      applyView();
      return;
    }
    var from = Object.assign({}, view), start = null;
    function step(t) {
      if (!start) start = t;
      var p = Math.min(1, (t - start) / 350);
      var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      view.k = from.k + (target.k - from.k) * e;
      view.x = from.x + (target.x - from.x) * e;
      view.y = from.y + (target.y - from.y) * e;
      if (p === 1) Object.assign(view, target); // land exactly, free of rounding
      applyView(p < 1);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // The creative's map rounds every service-area corner by 4px at the whole-of-WA view (the corner radius in the creative's Figma).
  // That's 4.8 units in the outline's space, as the creative's map draws the state at 0.83 of its size.
  var REGION_CORNER = 4.8;
  function roundedPath(pts, radius) {
    var n = pts.length, d = "";
    for (var i = 0; i < n; i++) {
      var p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
      var la = Math.hypot(a.x - p.x, a.y - p.y), lb = Math.hypot(b.x - p.x, b.y - p.y);
      var r = Math.min(radius, la / 2, lb / 2);
      var p1 = { x: p.x + (a.x - p.x) / la * r, y: p.y + (a.y - p.y) / la * r };
      var p2 = { x: p.x + (b.x - p.x) / lb * r, y: p.y + (b.y - p.y) / lb * r };
      d += (i ? "L" : "M") + p1.x.toFixed(2) + " " + p1.y.toFixed(2) + "Q" + p.x.toFixed(2) + " " + p.y.toFixed(2) + " " + p2.x.toFixed(2) + " " + p2.y.toFixed(2);
    }
    return d + "Z";
  }

  function drawOutline() {
    var svgNS = "http://www.w3.org/2000/svg";
    var group = document.createElementNS(svgNS, "g");
    el.stage.appendChild(group);
    el.stageGroup = group;
    function path(d, cls, transform) {
      var node = document.createElementNS(svgNS, "path");
      node.setAttribute("d", d);
      node.setAttribute("class", cls);
      if (transform) node.setAttribute("transform", transform);
      return node;
    }
    // The land and coastline are the creative's smoothed shapes (RC_COAST in outline.js), not the raw outline.
    var LAND = window.RC_COAST.land;
    function coast(shape, cls) { return path(shape.d, cls, shape.transform); }
    // The state is drawn blank, then each service area is shaded on top, clipped to the coastline.
    var defs = document.createElementNS(svgNS, "defs");
    var clip = document.createElementNS(svgNS, "clipPath");
    clip.setAttribute("id", "state-clip");
    clip.appendChild(coast(LAND, ""));
    defs.appendChild(clip);
    group.appendChild(defs);
    group.appendChild(coast(LAND, "state"));
    Object.keys(window.RC_REGION_SHAPES).forEach(function (variant) {
      var shapes = window.RC_REGION_SHAPES[variant];
      var regionGroup = document.createElementNS(svgNS, "g");
      regionGroup.setAttribute("clip-path", "url(#state-clip)");
      regionGroup.setAttribute("class", "regions");
      regionGroup.dataset.variant = variant;
      C.regions.forEach(function (r) {
        var pts = shapes[r.id].map(function (pt) { return window.projectWA(pt[1], pt[0]); });
        regionGroup.appendChild(path(roundedPath(pts, REGION_CORNER), "region region-" + r.id));
      });
      group.appendChild(regionGroup);
    });
    // The coastline is drawn 1.5px on the inside of the edge only (the design's "inside" stroke): a 3px stroke clipped to
    // the land. The clip sits on a plain wrapper, as a clip path is read in the clipped element's own (transformed) space.
    var wrap = document.createElementNS(svgNS, "g");
    wrap.setAttribute("clip-path", "url(#state-clip)");
    wrap.appendChild(coast(LAND, "state-edge"));
    group.appendChild(wrap);
    var labels = document.createElement("div");
    labels.className = "map-labels";
    labels.id = "map-labels";
    el.viewport.insertBefore(labels, el.markers);
  }

  var frameRequested = false;
  // While the zoom level is changing, the markers, names and region names just slide with the map, and are only worked out afresh
  // (groups, name spots) once it has been still for a moment. Redoing them every frame made names jump between spots
  // as the spacing changed. Panning at a steady zoom still redraws every frame.
  var renderedK = null, settleTimer = 0;
  function slideMarkers() {
    var nodes = el.markers.children, i, n;
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      if (n.dataset.ux === undefined) continue;
      n.style.left = (view.x + n.dataset.ux * view.k) + "px";
      n.style.top = (view.y + n.dataset.uy * view.k + Number(n.dataset.dy)) + "px";
    }
    var regions = document.querySelectorAll("#map-labels .region-label");
    for (i = 0; i < regions.length; i++) {
      n = regions[i];
      n.style.left = (view.x + n.dataset.ux * view.k + Number(n.dataset.ox)) + "px";
      n.style.top = (view.y + n.dataset.uy * view.k + Number(n.dataset.oy)) + "px";
    }
  }
  function applyView(skipClamp) {
    if (!skipClamp) clampView();
    el.stageGroup.setAttribute("transform", "translate(" + view.x + " " + view.y + ") scale(" + view.k + ")");
    if (renderedK !== null && view.k !== renderedK) {
      slideMarkers();
      clearTimeout(settleTimer);
      settleTimer = setTimeout(renderMarkers, 120);
      return;
    }
    if (!frameRequested) {
      frameRequested = true;
      requestAnimationFrame(function () { frameRequested = false; renderMarkers(); });
    }
  }

  function toScreen(ux, uy) { return { x: view.x + ux * view.k, y: view.y + uy * view.k }; }

  // ---------- Map: markers and clusters ----------
  // Groups shrink as you zoom in, and at full zoom every community shows on its own.
  function clusterRadius() {
    var zoom = zoomLevel();
    if (zoom >= MAX_ZOOM * 0.98) return 0;
    // Once zoomed in, only dots that would actually overlap are grouped.
    return zoom >= 12 ? 10 : CLUSTER_RADIUS;
  }

  function cluster(list) {
    var groups = [];
    var radius = clusterRadius();
    list.forEach(function (c) {
      var p = toScreen(c.x, c.y);
      var hit = null;
      for (var i = 0; i < groups.length; i++) {
        var g = groups[i];
        if (Math.abs(g.sx - p.x) < radius && Math.abs(g.sy - p.y) < radius) { hit = g; break; }
      }
      if (hit) {
        hit.items.push(c);
        var n = hit.items.length;
        hit.sx += (p.x - hit.sx) / n;
        hit.sy += (p.y - hit.sy) / n;
      } else {
        groups.push({ sx: p.x, sy: p.y, items: [c] });
      }
    });
    return groups;
  }

  function renderMarkers() {
    var zoom = zoomLevel();
    // Communities outside the current filter are left off the map altogether (client edit; version 1 showed them as blue dots).
    // Stories and the selected community show on their own; everything else groups when crowded. The selected community
    // always shows its pin, even if the filter would hide it.
    var solo = [], inFilter = [];
    communities.forEach(function (c) {
      if (c.id === state.selected) solo.push(c);
      else if (!matches(c)) return;
      else if (c.story && zoom >= STORY_SOLO_ZOOM) solo.push(c);
      else inFilter.push(c);
    });

    var clusters = cluster(inFilter);
    // Nudge any group that would sit on top of a story or selected dot just clear of it.
    solo.forEach(function (c) {
      var p = toScreen(c.x, c.y);
      clusters.forEach(function (g) {
        if (g.items.length < 2) return;
        var dx = g.sx - p.x, dy = g.sy - p.y, d = Math.hypot(dx, dy), min = 34;
        if (d >= min) return;
        if (d < 0.5) { dx = -1; dy = 1; d = Math.SQRT2; }
        g.sx = p.x + dx / d * min;
        g.sy = p.y + dy / d * min;
      });
    });
    var groups = [].concat(
      clusters,
      solo.map(function (c) {
        var p = toScreen(c.x, c.y);
        return { sx: p.x, sy: p.y, items: [c] };
      })
    );

    // Every marker is an obstacle for labels, so a name never sits under a neighbouring dot.
    // Single communities are Mid 1 dots centred on the spot (version 2; the red pin is now only the selected state).
    // The selected community is the larger outlined pin with its tip on the spot, so the marker (and its name) centres on
    // the pin's head, 14.9px above it.
    groups.forEach(function (g) {
      if (g.items.length > 1) return;
      var c = g.items[0];
      g.large = c.id === state.selected;
      if (g.large) g.sy -= 14.94;
    });
    var placedLabels = groups.map(function (g, i) {
      var r = g.items.length > 1 ? 19 : g.large ? 16 : g.items[0].story ? 15 : 11;
      return { x1: g.sx - r, x2: g.sx + r, y1: g.sy - r, y2: g.sy + r, owner: i };
    });
    var html = groups.map(function (g, i) {
      var style = 'style="left:' + g.sx + "px;top:" + g.sy + 'px"';
      // Where the spot sits on the map (outline units) and the marker's fixed screen offset from it (a pin's head is above its
      // tip), so the marker can follow the map while zooming without being rebuilt.
      var pos = ' data-ux="' + ((g.sx - view.x) / view.k) + '" data-uy="' + ((g.sy + (g.large ? 14.94 : 0) - view.y) / view.k) + '" data-dy="' + (g.large ? -14.94 : 0) + '"';
      if (g.items.length > 1) {
        var names = g.items.length + " communities, including " + g.items.slice(0, 3).map(function (c) { return c.name; }).join(", ");
        var hasStory = g.items.some(function (c) { return c.story; });
        if (hasStory) names += ", with a community story";
        return '<button type="button" class="marker is-cluster' + (hasStory ? " has-story" : "") + '" ' + style + pos +
          ' data-cluster="' + g.items.map(function (c) { return c.id; }).join(",") + '" aria-label="' + esc(names) + '. Zoom in.">' +
          '<span class="cluster">' + g.items.length + "</span></button>";
      }
      var c = g.items[0];
      var selected = c.id === state.selected;
      var labelPos = zoom >= LABEL_ZOOM ? placeLabel(placedLabels, i, g.sx, g.sy, c.name, g.large ? 24 : c.story ? 18 : 13) : null;
      // The creative's artwork (images/design/): the larger outlined pin for the selected community (recoloured bush green for a story
      // community, client edit), a Mid 1 dot for the rest, and a blue dot for communities outside the current filter.
      var storyDot = !g.large && c.story; // a community with a story is a larger bush green dot (client edit)
      var art = g.large ? (c.story ? "map-pin-large-green" : "map-pin-large") : storyDot ? "map-dot-story" : "map-dot";
      return '<button type="button" class="marker' + (g.large ? " pin pin-large" : storyDot ? " dot dot-story" : " dot") + (selected ? " selected" : "") + (c.story ? " is-story" : "") + (labelPos ? " has-label" : "") + '" ' + style + pos +
        ' data-id="' + c.id + '" aria-label="' + esc(displayName(c)) + (c.story ? ", community with a story" : "") + '">' +
        '<img class="marker-art" src="images/design/' + art + '.svg" alt="">' +
        (labelPos ? '<span class="marker-label at-' + labelPos + '">' + esc(c.name) + "</span>" : "") +
        '<span class="tooltip">' + esc(displayName(c)) + "</span></button>";
    }).join("");
    el.markers.innerHTML = html;
    renderRegionLabels(placedLabels);
    renderedK = view.k;
    clearTimeout(settleTimer);
  }

  // Region names dodge the markers and community names. Each takes the spot nearest the creative's position for it
  // (RC_REGION_LABELS) that overlaps least and keeps the name on its own region's land. Community names are placed first, so
  // a region name never pushes one out. The search is cheap: spots are tried nearest first and it stops once no spot
  // further out could beat the best so far.
  var regionSpots = null, landPath = null, regionPolys = {};
  function regionLabelSpots() {
    if (regionSpots) return regionSpots;
    regionSpots = [];
    for (var dy = -100; dy <= 100; dy += 10) for (var dx = -140; dx <= 140; dx += 10) regionSpots.push([dx, dy, Math.hypot(dx, dy)]);
    regionSpots.sort(function (a, b) { return a[2] - b[2]; });
    return regionSpots;
  }
  var landCtx = null, landT = null;
  function onLand(ux, uy) {
    if (!landPath) {
      landT = window.RC_COAST.land.transform.match(/matrix\(([^)]+)\)/)[1].split(/\s+/).map(Number); // a 0 0 d e f
      landPath = new Path2D(window.RC_COAST.land.d);
      landCtx = document.createElement("canvas").getContext("2d");
    }
    return landCtx.isPointInPath(landPath, (ux - landT[4]) / landT[0], (uy - landT[5]) / landT[3]);
  }
  function inPolygon(poly, x, y) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      if ((poly[i].y > y) !== (poly[j].y > y) && x < (poly[j].x - poly[i].x) * (y - poly[i].y) / (poly[j].y - poly[i].y) + poly[i].x) inside = !inside;
    }
    return inside;
  }
  function regionPoly(variant, id) {
    var key = variant + id;
    if (!regionPolys[key]) regionPolys[key] = window.RC_REGION_SHAPES[variant][id].map(function (pt) { return window.projectWA(pt[1], pt[0]); });
    return regionPolys[key];
  }
  function overlapArea(a, b) {
    var w = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1), h = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
    return w > 0 && h > 0 ? w * h : 0;
  }
  function renderRegionLabels(obstacles) {
    var variant = options.ngLands ? "ngLands" : "poster"; // option "Goldfields takes in the NG lands"
    var size = mapSize();
    var taken = obstacles.slice();
    // The Key and zoom buttons sit over the map, so names stay out from under them too.
    var vp = el.viewport.getBoundingClientRect();
    [".legend", ".zoom"].forEach(function (sel) {
      var node = document.querySelector(sel);
      if (!node) return;
      var b = node.getBoundingClientRect();
      if (b.width) taken.push({ x1: b.left - vp.left - 6, x2: b.right - vp.left + 6, y1: b.top - vp.top - 6, y2: b.bottom - vp.top + 6 });
    });
    document.getElementById("map-labels").innerHTML = C.regions.map(function (r) {
      var at = window.RC_REGION_LABELS[r.id], u = window.projectWA(at[1], at[0]), home = toScreen(u.x, u.y);
      var w = textWidth(r.name, "600 16px Inter, sans-serif") + r.name.length * 0.64 + 4, h = 18;
      var poly = regionPoly(variant, r.id);
      var best = { cost: Infinity, x: home.x, y: home.y };
      // Far off screen there's nothing to dodge: leave the name where it belongs.
      var visible = home.x > -300 && home.x < size.w + 300 && home.y > -300 && home.y < size.h + 300;
      var spots = visible ? regionLabelSpots() : [[0, 0, 0]];
      for (var i = 0; i < spots.length; i++) {
        var sp = spots[i];
        if (sp[2] * 0.5 >= best.cost) break; // nothing further out can win
        var cx = home.x + sp[0], cy = home.y + sp[1];
        var box = { x1: cx - w / 2 - 3, x2: cx + w / 2 + 3, y1: cy - h / 2 - 2, y2: cy + h / 2 + 2 };
        var cost = sp[2] * 0.5;
        if (visible && (box.x1 < 4 || box.x2 > size.w - 4)) cost += 400; // keep the whole name inside the map
        for (var k = 0; k < taken.length && cost < best.cost; k++) cost += overlapArea(box, taken[k]);
        if (cost >= best.cost) continue;
        // Nine points around the name should all sit on this region's land; each that doesn't costs a lot.
        for (var gx = -1; gx <= 1 && cost < best.cost; gx++) for (var gy = -1; gy <= 1; gy++) {
          var ux = (cx + gx * w / 2 - view.x) / view.k, uy = (cy + gy * h / 2 - view.y) / view.k;
          if (!inPolygon(poly, ux, uy) || !onLand(ux, uy)) cost += 150;
        }
        if (cost < best.cost) best = { cost: cost, x: cx, y: cy, box: box };
      }
      if (best.box) taken.push(best.box);
      return '<span class="region-label region-label-' + r.id + '" style="left:' + best.x + "px;top:" + best.y + 'px" data-ux="' + u.x + '" data-uy="' + u.y +
        '" data-ox="' + (best.x - home.x) + '" data-oy="' + (best.y - home.y) + '">' + esc(r.name) + "</span>";
    }).join("");
  }

  // Puts a community's name in the first free spot around its dot: right, then left, above, below and the
  // corners. Returns that position, or null when every spot would overlap another name or marker.
  var LABEL_SPOTS = ["right", "left", "top", "bottom", "top-right", "top-left", "bottom-right", "bottom-left"];
  function placeLabel(placed, owner, x, y, text, gap) {
    var w = textWidth(text), h = 20, corner = gap > 20 ? 13 : gap > 13 ? 7 : 5;
    for (var i = 0; i < LABEL_SPOTS.length; i++) {
      var spot = LABEL_SPOTS[i];
      var cx = spot === "right" ? x + gap + w / 2 : spot === "left" ? x - gap - w / 2
        : spot.indexOf("right") > 0 ? x + corner + w / 2 : spot.indexOf("left") > 0 ? x - corner - w / 2 : x;
      var cy = spot.indexOf("top") === 0 ? y - gap - h / 2 : spot.indexOf("bottom") === 0 ? y + gap + h / 2 : y;
      // Sized for the bold highlighted state, so the name still fits when hovered or selected.
      var box = { x1: cx - w / 2 - 6, x2: cx + w / 2 + 6, y1: cy - h / 2 - 1, y2: cy + h / 2 + 1 };
      var clash = placed.some(function (b) {
        return b.owner !== owner && box.x1 < b.x2 && box.x2 > b.x1 && box.y1 < b.y2 && box.y2 > b.y1;
      });
      if (!clash) {
        placed.push(box);
        return spot;
      }
    }
    return null;
  }

  var measureCtx = document.createElement("canvas").getContext("2d");
  function textWidth(text, font) {
    measureCtx.font = font || "600 16px Inter, sans-serif"; // the highlighted name is Inter Semibold in the creative's design
    return measureCtx.measureText(text).width;
  }

  // ---------- Map: interaction ----------
  var pointers = new Map();
  var gesture = null;
  var moved = false;

  // ---------- Map: key ----------
  // The key shows on load, then tucks away into a "Key" button the first time someone uses the map.
  var legend = document.getElementById("legend");
  var legendToggle = document.getElementById("legend-toggle");
  var legendTouched = false;
  function setLegend(open) {
    legend.classList.toggle("collapsed", !open);
    legendToggle.setAttribute("aria-expanded", String(open));
  }
  function collapseLegendOnFirstUse() {
    if (legendTouched) return;
    legendTouched = true;
    setLegend(false);
  }
  legendToggle.addEventListener("click", function () {
    legendTouched = true;
    setLegend(legend.classList.contains("collapsed"));
  });
  legend.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  if (isMobile()) { legendTouched = true; setLegend(false); }

  el.viewport.addEventListener("pointerdown", function (e) {
    collapseLegendOnFirstUse();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = false;
    gesture = startGesture();
  });
  window.addEventListener("pointermove", function (e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    var g = startGesture();
    if (!gesture) return;
    var dx = g.cx - gesture.cx, dy = g.cy - gesture.cy;
    if (!moved && Math.hypot(dx, dy) < 5 && Math.abs(g.dist - gesture.dist) < 5) return;
    if (!moved) {
      moved = true;
      el.viewport.classList.add("dragging");
      try { el.viewport.setPointerCapture(e.pointerId); } catch (err) { /* pointer already released */ }
    }
    var rect = el.viewport.getBoundingClientRect();
    if (gesture.dist && g.dist) {
      zoomAt(g.dist / gesture.dist, g.cx - rect.left, g.cy - rect.top);
    }
    view.x += dx;
    view.y += dy;
    applyView();
    gesture = g;
  });
  function endPointer(e) {
    pointers.delete(e.pointerId);
    gesture = pointers.size ? startGesture() : null;
    if (!pointers.size) el.viewport.classList.remove("dragging");
  }
  window.addEventListener("pointerup", endPointer);
  window.addEventListener("pointercancel", endPointer);

  function startGesture() {
    var pts = Array.from(pointers.values());
    if (!pts.length) return null;
    var cx = pts.reduce(function (s, p) { return s + p.x; }, 0) / pts.length;
    var cy = pts.reduce(function (s, p) { return s + p.y; }, 0) / pts.length;
    var dist = pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0;
    return { cx: cx, cy: cy, dist: dist };
  }

  // Focusing an off-screen marker (e.g. by tabbing) would scroll the clipped map layer out of line with the outline.
  el.map.addEventListener("scroll", function () { el.map.scrollTop = 0; el.map.scrollLeft = 0; });

  el.viewport.addEventListener("wheel", function (e) {
    e.preventDefault();
    collapseLegendOnFirstUse();
    var rect = el.viewport.getBoundingClientRect();
    zoomSmooth(Math.exp(-e.deltaY * 0.0022), e.clientX - rect.left, e.clientY - rect.top);
  }, { passive: false });

  el.markers.addEventListener("click", function (e) {
    var target = e.target.closest(".marker");
    if (!target || moved) return;
    if (target.dataset.id) {
      openProfile(target.dataset.id);
    } else if (target.dataset.cluster) {
      zoomToCommunities(target.dataset.cluster.split(","));
    }
  });

  document.querySelectorAll("[data-zoom]").forEach(function (button) {
    button.addEventListener("click", function () {
      collapseLegendOnFirstUse();
      var a = visibleArea();
      zoomSmooth(button.dataset.zoom === "in" ? 1.6 : 1 / 1.6, a.x + a.w / 2, a.y + a.h / 2);
    });
  });

  function zoomToCommunities(ids) {
    var items = ids.map(function (id) { return byId[id]; });
    var xs = items.map(function (c) { return c.x; }), ys = items.map(function (c) { return c.y; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var a = visibleArea();
    var fitK = Math.min((a.w * 0.6) / Math.max(maxX - minX, 1), (a.h * 0.6) / Math.max(maxY - minY, 1));
    var zoom = Math.max(zoomLevel() * 2, Math.min(fitK / baseK, MAX_ZOOM));
    centreOn((minX + maxX) / 2, (minY + maxY) / 2, zoom, true);
  }

  // ---------- Panel: home ----------
  function renderHome() {
    var count = activeFilterCount();
    var results = search(state.query);
    var resultsHtml = "";
    if (state.query.trim()) {
      // Results drop down over the content below, like a native select, so the story list doesn't jump as you type.
      resultsHtml = '<ul class="results" id="results" aria-label="Search results"' + (state.resultsOpen ? "" : " hidden") + ">" + (results.length
        ? results.map(function (c) {
          return '<li><button type="button" data-open="' + c.id + '"><span>' + esc(displayName(c)) +
            "</span><small>" + esc(regionsById[c.region].name) + "</small></button></li>";
        }).join("")
        : '<li class="empty">No communities match “' + esc(state.query) + "”</li>") + "</ul>";
    }
    var stories = C.stories.map(function (s) {
      var c = byId[s.community];
      // The whole card is clickable: the title is its one link, stretched over the card (no "Read more").
      return '<article class="story-card"><h3><a href="#community=' + c.id + '" data-open="' + c.id + '">' + esc(s.label || displayName(c)) + "</a></h3>" +
        "<p>" + esc(s.summary) + "</p>" + storyImage(s, "thumb") + "</article>";
    }).join("");

    return '<div class="home">' +
      "<h1>Power for remote communities</h1>" +
      '<p class="intro">See the work we\'re doing with ' + communities.length + " remote Aboriginal communities across WA to keep the power on, safely and reliably.</p>" +
      '<form class="search" role="search" id="search-form">' +
      '<label class="visually-hidden" for="search-input">Search communities</label>' +
      '<div class="search-field"><input id="search-input" type="search" autocomplete="off" placeholder="' + (isMobile() ? "Search" : "Search communities") + '" value="' + esc(state.query) + '" aria-controls="results">' +
      '<button type="submit" aria-label="Search">' + icon("search") + "</button>" + resultsHtml + "</div>" +
      '<button type="button" class="btn btn-secondary" data-action="filters">' + icon("filter") + "Filters" + (count ? ' <span class="count">' + count + "</span>" : "") + "</button>" +
      "</form>" +
      '<section class="stories band" id="stories" aria-label="Community stories">' + stories + "</section>" +
      "</div>";
  }

  // ---------- Panel: filters ----------
  function tile(group, item, opts) {
    opts = opts || {};
    var pressed = state.filters[group].has(item.id);
    // A Type of work option with no artwork yet shows a crossed, dashed box so the labels still line up.
    var iconHtml = item.icon ? icon(item.icon) : group === "type" ? icon("placeholder") : "";
    return '<button type="button" class="tile' + (iconHtml ? "" : " no-icon") + '" aria-pressed="' + pressed +
      '" data-filter="' + group + '" data-value="' + item.id + '">' + iconHtml +
      '<span class="label">' + esc(item.name) + (item.description ? '<span class="desc">' + esc(item.description) + "</span>" : "") + "</span>" +
      (opts.count != null ? '<span class="count">' + opts.count + "</span>" : "") + "</button>";
  }

  // Each filter is a folded-up group: one big button (name, how many are chosen, a chevron) that opens its options on a click.
  function filterGroup(id, name, body) {
    var open = !!state.openGroups[id];
    var chosen = state.filters[id].size;
    return '<section class="filter-group">' +
      '<h3><button type="button" class="group-toggle" data-action="toggle-group" data-group="' + id + '" aria-expanded="' + open + '" aria-controls="fg-' + id + '">' +
      '<span class="label">' + name + "</span>" + (chosen ? '<span class="count">' + chosen + " selected</span>" : "") + icon("chevron-down") + "</button></h3>" +
      '<div class="group-body" id="fg-' + id + '" role="group" aria-label="' + name + '"' + (open ? "" : " hidden") + ">" + body + "</div></section>";
  }

  function renderFilters() {
    var n = matchingCount();
    return '<div class="filters">' +
      '<div class="filters-head"><h2><button type="button" data-action="home" aria-label="Back">' + icon("chevron-left") + "</button>Filters</h2>" +
      '<button type="button" class="text-link" data-action="clear">Clear all</button></div>' +
      '<div class="filters-body">' +
      filterGroup("region", "Region", C.regions.map(function (r) {
        return tile("region", r, { count: communities.filter(function (c) { return c.region === r.id; }).length });
      }).join("")) +
      filterGroup("rsp", "Service provider", C.rspList.map(function (r) {
        return tile("rsp", r, { count: communities.filter(function (c) { return C.rsps[c.region] === r.id; }).length });
      }).join("")) +
      filterGroup("program", "Program", C.programs.map(function (p) { return tile("program", p); }).join("")) +
      filterGroup("type", "Type of work", C.workTypes.map(function (t) { return tile("type", t); }).join("")) +
      filterGroup("status", "Status", C.statuses.map(function (s) { return tile("status", s); }).join("")) +
      "</div>" +
      '<div class="filters-foot"><button type="button" class="btn btn-link" data-action="clear">Clear all</button>' +
      '<button type="button" class="btn btn-primary" data-action="home">Show ' + n + " " + (n === 1 ? "community" : "communities") + "</button></div>" +
      "</div>";
  }

  // ---------- Panel: profile ----------
  // A work is a tight block like the old milestone rows (client edit): dark red when completed, pale with a red border
  // when in progress, outlined only when planned. The status shows in colour and in the small line's text.
  function workItem(w) {
    // Works icons use the creative's hand-drawn versions where the design has them (images/design/), else the sprite.
    var art = w.art ? '<img class="work-icon" src="' + w.art + '" alt="">' : DESIGN_WORK_ICONS.indexOf(w.icon) > -1 ? '<img class="work-icon" src="images/design/work-' + w.icon + '.svg" alt="">' : icon(w.icon);
    return '<li class="work-item ' + w.status + '"><span class="work-art">' + art + "</span>" +
      "<span><strong>" + esc(w.title) + "</strong><small>" + esc((w.program ? programsById[w.program].shortName + " · " : "") + w.when) + "</small></span></li>";
  }

  var DESIGN_WORK_ICONS = ["battery", "fuel", "power-lines", "meter"];

  // Completed first, then in progress, then planned; the order within each stays as the data has it.
  function worksByStatus(c) {
    var rows = C.statuses.map(function (st) {
      return c.works.filter(function (w) { return w.status === st.id; }).map(workItem).join("");
    }).join("");
    return '<ul class="work-list" aria-label="Works">' + rows + "</ul>";
  }

  function contactBlock() {
    var k = C.contact;
    return '<section class="band contact" id="yarn" aria-label="Your local service provider"><small>Your local service provider</small>' +
      "<h3>" + esc(k.heading) + "</h3><p>" + esc(k.body) + "</p>" +
      '<div class="buttons"><a class="btn btn-primary" href="tel:">' + icon("call") + "Call " + esc(k.phone) + "</a>" +
      '<a class="btn btn-secondary" href="mailto:">' + icon("email") + "Email</a></div>" +
      '<p class="alert">' + esc(k.emergency) + "</p></section>";
  }

  // The service provider band sits directly under the details (client edit, 2 Dec 2026). The earlier layout option keeps it near
  // the end, above the nearby communities.
  function contactUp(c) { return options.classicProfile ? "" : rspBlock(c); }
  function contactDown() { return options.classicProfile ? contactBlock() : ""; }

  // The current layout's service provider block (client edit, 2 Dec 2026): no band or torn edges, set like the details above it
  // (same sides and label and value styles), showing the community's real Regional Service Provider, with Call, Email and the
  // emergency line. The "Yarn with them..." text is gone. The earlier layout keeps contactBlock().
  function rspBlock(c) {
    var k = C.contact;
    return '<section class="contact rsp" id="yarn" aria-label="Regional service provider">' +
      fact("Regional service provider", rspName(c)) +
      '<div class="buttons"><a class="btn btn-primary" href="tel:">' + icon("call") + "Call " + esc(k.phone) + "</a>" +
      '<a class="btn btn-secondary" href="mailto:">' + icon("email") + "Email</a></div>" +
      '<p class="alert">' + esc(k.emergency) + "</p></section>";
  }

  function nearbyList(c, howMany) {
    var near = communities.filter(function (o) { return o.id !== c.id; })
      .map(function (o) { return { c: o, km: distanceKm(c, o) }; })
      .sort(function (a, b) { return a.km - b.km; })
      .slice(0, howMany);
    return '<section aria-labelledby="nearby-h"><h3 id="nearby-h">Nearby communities</h3><ul class="nearby">' +
      near.map(function (n) {
        return '<li><button type="button" data-open="' + n.c.id + '">' + icon("pin") +
          '<span class="text"><strong>' + esc(n.c.name) + "</strong><small>" + Math.round(n.km) + " km away" +
          (n.c.story ? " · Community story" : "") + "</small></span>" + icon("chevron-right") + "</button></li>";
      }).join("") + "</ul></section>";
  }

  // The nearby communities, which close every profile.
  function profileFoot(c, howMany) {
    return '<div class="section nearby-section">' + nearbyList(c, howMany) + "</div>";
  }

  function profileBar(c) {
    // The earlier layout (option) keeps the name below the photo, so its bar holds only the buttons.
    var title = options.classicProfile ? "" : '<h2 id="profile-title">' + esc(c.name) + "</h2>";
    return '<div class="profile-bar">' + title + '<div class="actions"><button type="button" data-action="share" aria-label="Share ' + esc(c.name) + '">' + icon("share") + "</button>" +
      '<button type="button" data-action="close" aria-label="Close">' + icon("close") + "</button></div></div>";
  }

  function renderProfile(c) {
    return c.story ? renderStoryProfile(c) : renderSimpleProfile(c);
  }

  function renderStoryProfile(c) {
    var s = c.story;
    // Sections and "bands" follow the creative's treatment (Nov 2026): plain sections on the sand background,
    // and full-width bands with torn top and bottom edges for the About box, the quote and the service provider.
    var storyHtml = '<section class="section story" id="story"><h3>' + esc(s.title) + "</h3>" +
      s.body.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
    // Article link straight after the story text. Its text is the article title, never "Read more" (WCAG 2.4.4 link purpose).
    if (s.article) {
      storyHtml += '<p class="story-article">' +
        '<a class="link-arrow" href="' + esc(s.article.url) + '">' + esc(s.article.title) + icon("arrow-right") + "</a></p>";
    }
    // Video, quote, photos and before-and-after only show where a story has them (Papulankutja, as placeholders).
    if (s.video) {
      storyHtml += '<div class="placeholder video"><span class="play"><img src="images/design/play.svg" alt=""></span>' + esc(s.video) + "</div>" +
        '<p class="caption">Captions and transcript available</p>';
    }
    storyHtml += "</section>";
    if (s.quote) storyHtml += '<blockquote class="band quote"><p>' + esc(s.quote) + "</p><footer>" + esc(s.quoteBy) + "</footer></blockquote>";
    var media = "";
    if (s.photos) {
      // A plain gallery (client edit): every photo tiles across and down the panel, with no "View all" or "+ more".
      var tiles = "";
      for (var pi = 0; pi < s.photos; pi++) tiles += '<div class="placeholder">Photo</div>';
      media += '<section class="media"><div class="section-head"><h3>Photos</h3></div><div class="photos">' + tiles + "</div></section>";
    }
    if (s.beforeAfter) {
      media += '<section class="media"><div class="section-head"><h3>Before and after</h3></div><div class="before-after">' +
        '<div><div class="placeholder">Photo</div><p class="caption">' + esc(s.beforeAfter[0]) + "</p></div>" +
        '<div><div class="placeholder">Photo</div><p class="caption">' + esc(s.beforeAfter[1]) + "</p></div></div></section>";
    }

    // The name sits in the header, then the phonetics, any other names and the photo; the details follow the photo (client edit).
    return profileBar(c) + profileIntro(c) +
      storyImage(s, "hero") +
      '<div class="profile-main">' +
      '<div class="profile-name">' + profileNameRow(c) +
        factsBlock(commonFacts(c) + fact("Population", "[About 000 people]")) + "</div>" +
      contactUp(c) +
      aboutBlock(c) +
      storyHtml +
      (media ? '<div class="section">' + media + "</div>" : "") +
      contactDown() + profileFoot(c, 3) +
      "</div>";
  }

  function renderSimpleProfile(c) {
    var programs = [];
    c.works.forEach(function (w) { if (w.program && programs.indexOf(w.program) === -1) programs.push(w.program); });
    var explainers = programs.map(function (id) {
      var e = programsById[id].explainer;
      return '<div class="explainer"><h3>' + esc(e.title) + "</h3><p>" + esc(e.body) + "</p>" +
        '<a class="link-arrow" href="#">' + esc(e.link) + icon("arrow-right") + "</a></div>";
    }).join("");

    return profileBar(c) + profileIntro(c) +
      '<div class="profile-main simple">' +
      '<div class="profile-name">' + profileNameRow(c) +
        factsBlock(commonFacts(c)) + "</div>" +
      contactUp(c) +
      aboutBlock(c) +
      (explainers ? '<div class="section">' + explainers + "</div>" : "") +
      contactDown() + profileFoot(c, 2) +
      "</div>";
  }

  // Under the name (which sits in the profile bar): its phonetic spelling with a "hear it said" button beside it, then any other
  // names. The clip will be a community member saying the name (with permission), not text-to-speech, which gets Aboriginal names wrong.
  // Phonetics are respelled in the style Australian media use, stress in capitals. Real ones go in `communityPhonetics` in content.js.
  function profileIntro(c) {
    if (options.classicProfile) return ""; // the earlier layout puts the name, button and other names below the photo instead
    var aka = c.otherNames.length ? '<p class="aka">Also known as ' + esc(c.otherNames.join(", ")) + "</p>" : "";
    return '<div class="profile-intro"><div class="phonetic-row"><p class="phonetic"><span class="visually-hidden">Pronounced </span>' +
      esc(C.communityPhonetics[c.id] || C.phoneticPlaceholder) + "</p>" +
      '<button type="button" class="say-name" data-action="say-name" aria-label="Hear how to say ' + esc(c.name) + '">' +
      icon("sound") + "</button></div>" + aka + "</div>";
  }

  // The earlier layout (the "Content pane layout variant" option): the name with its hear-it button and any other names sit
  // below the photo, in the same block as the details, with no phonetics, and the bar sticks. Returns "" in the current layout.
  function profileNameRow(c) {
    if (!options.classicProfile) return "";
    var aka = c.otherNames.length ? '<p class="aka">Also known as ' + esc(c.otherNames.join(", ")) + "</p>" : "";
    return '<div class="name-row"><h2 id="profile-title">' + esc(c.name) + "</h2>" +
      '<button type="button" class="say-name" data-action="say-name" aria-label="Hear how to say ' + esc(c.name) + '">' +
      icon("sound") + "</button></div>" + aka;
  }

  // The Regional Service Provider follows the region; Traditional Owner groups and languages come from content.js, comma separated.
  function rspName(c) {
    var id = C.rsps[c.region];
    return id ? C.rspList.filter(function (r) { return r.id === id; })[0].name : "[RSP name]";
  }
  function nameList(c, key, placeholder) {
    var d = C.communityDetails[c.id];
    return d && d[key] && d[key].length ? d[key].join(", ") : placeholder;
  }

  // The same details in the same order on both profiles (client edit): Traditional Owners and Languages spoken, then Region and
  // Service provider. A story profile adds Population underneath.
  function commonFacts(c) {
    return fact("Traditional Owners", nameList(c, "owners", "[Traditional Owner group]")) +
      fact("Languages spoken", nameList(c, "languages", "[Traditional language]")) +
      fact("Region", regionsById[c.region].name) + (options.classicProfile ? fact("Service provider", rspName(c)) : "");
  }

  // The community's key details (region, service provider and so on) sit under its name, above the sand band (client edit).
  function factsBlock(facts) {
    return '<div class="facts">' + facts + "</div>";
  }

  // The sand band holds only the works: what's been done and what's planned (it replaced the transition milestones here, client edit).
  function aboutBlock(c) {
    return '<section class="band about" id="work" aria-label="Works in ' + esc(c.name) + '">' +
      '<div class="works">' + worksByStatus(c) + "</div></section>";
  }

  // A story's photo, or a grey placeholder if it hasn't got one. The card thumbnail is decorative (the card is
  // already named by its title), so it has empty alt text; the profile's hero photo is described.
  function storyImage(s, kind) {
    if (!s.image) return '<div class="placeholder ' + kind + '"' + (kind === "thumb" ? ' aria-hidden="true">Image' : ">Hero photo (with consent)") + "</div>";
    return '<img class="photo ' + kind + '" src="' + esc(s.image) + '" alt="' + (kind === "thumb" ? "" : esc(s.imageAlt)) + '">';
  }

  function fact(label, value) {
    return '<div class="fact"><span>' + esc(label) + "</span><strong>" + esc(value).replace(/\//g, "/<wbr>") + "</strong></div>"; // e.g. Esperance/Goldfields can wrap on mobile
  }

  // ---------- Panel rendering ----------
  // The creative's base plate closes the home and profile panes: a torn, patterned edge, then a solid bar with "Back to top".
  // onBand: the landing's sand band shows through; onWhite: the current profile layout's white nearby section runs down to the plate.
  function backToTop(onBand, onWhite) {
    var bare = onBand || onWhite;
    return '<div class="base-plate' + (onBand ? " on-band" : "") + (onWhite ? " on-white" : "") + '"><img src="images/design/base-plate' + (bare ? "-no-backing" : "") + '.svg" alt="">' +
      '<button type="button" class="back-top" data-action="top"><img src="images/design/back-to-top-icon.svg" alt="">Back to top</button></div>';
  }

  function render(opts) {
    opts = opts || {};
    var c = state.selected ? byId[state.selected] : null;
    var html = state.view === "filters" ? renderFilters() : state.view === "profile" && c ? renderProfile(c) : renderHome() + backToTop(true);
    if (state.view === "profile" && c) html += backToTop(false, !options.classicProfile);
    var scroll = el.body.scrollTop;
    el.body.innerHTML = html;
    el.body.scrollTop = opts.keepScroll ? scroll : 0;

    el.panel.classList.toggle("profile", state.view === "profile");
    el.map.classList.toggle("sheet-profile", state.view === "profile");
    el.panel.classList.toggle("filters-open", state.view === "filters");
    el.panel.classList.toggle("expanded", state.expanded);
    renderMarkers();
  }

  function openProfile(id, opts) {
    var c = byId[id];
    if (!c) return;
    opts = opts || {};
    state.view = "profile";
    state.selected = id;
    state.expanded = false;
    state.query = "";
    setHash("community=" + id);
    render();
    centreOn(c.x, c.y, Math.max(zoomLevel(), 5), !opts.instant);
    var title = document.getElementById("profile-title");
    if (title && !opts.instant) { title.setAttribute("tabindex", "-1"); title.focus({ preventScroll: true }); }
  }

  function goHome() {
    state.view = "home";
    state.selected = null;
    state.expanded = false;
    setHash("");
    render();
  }

  // The cross (and Escape) close the profile and glide the map back to the opening whole-of-WA view.
  function closeProfile() {
    goHome();
    fitState(true);
  }

  function setHash(value) {
    var next = value ? "#" + value : location.pathname + location.search;
    if (("#" + value) === location.hash || (!value && !location.hash)) return;
    history.replaceState(null, "", next);
  }

  function share() {
    var url = location.href;
    var c = state.selected && byId[state.selected];
    var title = c ? c.name + " · Remote Communities Map" : "Remote Communities Map";
    if (navigator.share && isMobile()) {
      navigator.share({ title: title, url: url }).catch(function () { /* share sheet dismissed */ });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () { toast("Link copied"); }, function () { toast(url); });
    } else {
      toast(url);
    }
  }

  // ---------- Panel events ----------
  el.body.addEventListener("click", function (e) {
    var t = e.target.closest("[data-open],[data-action],[data-filter],[data-jump]");
    if (!t) return;
    if (t.dataset.open) {
      e.preventDefault();
      openProfile(t.dataset.open);
    } else if (t.dataset.filter) {
      var set = state.filters[t.dataset.filter];
      if (set.has(t.dataset.value)) set.delete(t.dataset.value); else set.add(t.dataset.value);
      render({ keepScroll: true });
    } else if (t.dataset.jump) {
      // In-panel link (e.g. "Yarn with us"): scroll the panel rather than change the route hash.
      e.preventDefault();
      var target = document.getElementById(t.dataset.jump);
      if (target) {
        if (isMobile()) { state.expanded = true; el.panel.classList.add("expanded"); }
        el.body.scrollTo({ top: target.offsetTop - 64, behavior: "smooth" });
      }
    } else {
      handleAction(t.dataset.action, e);
    }
  });

  document.querySelector(".site-header").addEventListener("click", function (e) {
    var t = e.target.closest("[data-action]");
    if (t) handleAction(t.dataset.action, e);
  });

  function handleAction(action, e) {
    if (e) e.preventDefault();
    switch (action) {
      case "home":
        goHome();
        break;
      case "top":
        // Scroll the pane (not the page) back to the start, and move focus there so keyboard users don't stay at the bottom.
        el.body.scrollTo({ top: 0, behavior: "smooth" });
        var top = document.getElementById("profile-title") || document.querySelector(".home h1");
        if (top) { top.setAttribute("tabindex", "-1"); top.focus({ preventScroll: true }); }
        break;
      case "reset":
        // The logo returns to the page-load state: no profile, search or filters, and the whole-of-WA view.
        state.query = "";
        state.openGroups = {};
        Object.keys(state.filters).forEach(function (k) { state.filters[k].clear(); });
        goHome();
        fitState(true);
        break;
      case "close":
        closeProfile();
        break;
      case "filters":
        state.view = "filters";
        state.expanded = false;
        render();
        break;
      case "clear":
        Object.keys(state.filters).forEach(function (k) { state.filters[k].clear(); });
        render({ keepScroll: true });
        break;
      case "toggle-group":
        var gid = e.target.closest("[data-group]").dataset.group;
        state.openGroups[gid] = !state.openGroups[gid];
        render({ keepScroll: true });
        break;
      case "share":
        share();
        break;
      case "say-name":
        // Placeholder: no recordings yet. Show the playing state for about as long as a clip would last.
        var btn = e && e.target.closest(".say-name");
        if (btn) { btn.classList.add("playing"); setTimeout(function () { btn.classList.remove("playing"); }, 1600); }
        toast("[A recording of the correct pronunciation of " + byId[state.selected].name + " plays here]");
        break;
      case "soon":
        toast("This page is not part of the prototype");
        break;
      case "stories":
        if (state.view !== "home") goHome();
        state.expanded = true;
        el.panel.classList.add("expanded");
        document.getElementById("stories").scrollIntoView({ behavior: "smooth" });
        break;
      case "search":
        if (state.view !== "home") goHome();
        state.expanded = true;
        el.panel.classList.add("expanded");
        document.getElementById("search-input").focus();
        break;
    }
  }

  el.body.addEventListener("input", function (e) {
    if (e.target.id !== "search-input") return;
    state.query = e.target.value;
    state.resultsOpen = true;
    // On mobile, open the sheet to full height so the results aren't cut off at the bottom of the screen.
    if (isMobile() && !state.expanded) {
      state.expanded = true;
      el.panel.classList.add("expanded");
    }
    var pos = e.target.selectionStart;
    render({ keepScroll: true });
    var input = document.getElementById("search-input");
    input.focus();
    input.setSelectionRange(pos, pos);
  });
  // The results close when you click, tap or tab anywhere outside the search field, or press Escape, and reopen when you return to it.
  function setResultsOpen(open) {
    state.resultsOpen = open;
    var list = document.getElementById("results");
    if (list) list.hidden = !open;
  }
  document.addEventListener("focusin", function (e) {
    if (e.target.id === "search-input") setResultsOpen(true);
    else if (!e.target.closest(".search-field")) setResultsOpen(false);
  });
  document.addEventListener("click", function (e) {
    if (e.target.id === "search-input") setResultsOpen(true);
    else if (state.resultsOpen && !e.target.closest(".search-field")) setResultsOpen(false);
  });

  el.body.addEventListener("submit", function (e) {
    e.preventDefault();
    var first = search(state.query)[0];
    if (first) openProfile(first.id);
  });

  document.addEventListener("keydown", function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== "checkbox";
    if (e.shiftKey && e.key.toLowerCase() === "o" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      togglePanel("options");
      return;
    }
    if (e.shiftKey && e.key.toLowerCase() === "c" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      togglePanel("colours");
      return;
    }
    if (e.key === "Escape" && (!el.colours.hidden || !el.options.hidden)) {
      if (!el.colours.hidden) togglePanel("colours", false); else togglePanel("options", false);
      return;
    }
    if (e.key === "Escape" && state.resultsOpen && document.getElementById("results")) {
      setResultsOpen(false);
      return;
    }
    if (e.key === "Escape" && state.view === "profile") closeProfile();
    else if (e.key === "Escape" && state.view !== "home") goHome();
  });



  window.addEventListener("hashchange", routeFromHash);
  function routeFromHash() {
    var m = location.hash.match(/community=([a-z0-9-]+)/);
    if (m && byId[m[1]]) openProfile(m[1], { instant: true });
  }

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var c = state.selected && byId[state.selected];
      fitState();
      if (c) centreOn(c.x, c.y, 5, false);
    }, 150);
  });

  // ---------- Prototype options (Shift + O) ----------
  // Layout experiments that can be switched on and off. Settings are remembered in this browser, and
  // URL parameters (e.g. ?ngLands=1) override them so a particular set-up can be shared as a link.
  var OPTIONS = [
    { id: "ngLands", label: "Goldfields takes in the NG lands",
      description: "Redraws Esperance/Goldfields north along the border to cover the Ngaanyatjarra lands communities it services, instead of the poster's straight band.", initial: false },
    { id: "regionColours", panel: "colours", label: "Region-specific colours",
      description: "Gives each service area its own flat colour with no borders: a pale green Kimberley, pale teal Pilbara, pale yellow Gascoyne/Mid West and pale blue Esperance/Goldfields.", initial: false },
    { id: "rcPalette", panel: "colours", label: "RC palette colours",
      description: "Gives each service area a strong flat colour from the RC palette: sage green Kimberley, yellow Pilbara, orange Gascoyne/Mid West and bush green Esperance/Goldfields.", initial: false },
    { id: "customMap", panel: "colours", label: "Custom map colours",
      description: "Opens colour pickers for each service area's fill, the outline colour and weight, the blank area, the sea, and the region and community names (colour, outline colour and outline weight), so colours can be tried live. Takes over from the two colour options.", initial: false },
    { id: "classicProfile", label: "Content pane layout variant",
      description: "Switches profiles to the earlier layout: a header that stays put, with the name under the photo and no phonetics.", initial: false },
  ];
  var OPTIONS_KEY = "rcm-prototype-options";
  el.options = document.getElementById("options");
  el.colours = document.getElementById("colours"); // Shift + C: every colour option
  var options = loadOptions();

  // Custom map colours (option "Custom map colours"): the values the pickers set. They start from today's default look.
  var MAP_STYLE_KEY = "rcm-map-style";
  var MAP_STYLE = [
    { id: "kimberley", group: "Service areas", label: "Kimberley fill", type: "color", def: "#eae7e2" },
    { id: "pilbara", label: "Pilbara fill", type: "color", def: "#f2f0ec" },
    { id: "gascoyne", label: "Gascoyne/Mid West fill", type: "color", def: "#f7f6f4" },
    { id: "goldfields", label: "Esperance/Goldfields fill", type: "color", def: "#f2f0ec" },
    { id: "stroke", label: "Outline colour", type: "color", def: "#d9d3ca" },
    { id: "weight", label: "Outline weight (px)", type: "number", def: 2 },
    { id: "swis", label: "Blank area (South West)", type: "color", def: "#fbfbfa" },
    { id: "sea", label: "Sea", type: "color", def: "#e3ebf7" },
    { id: "rlabel", group: "Region names", label: "Text colour", type: "color", def: "#780d02" },
    { id: "rlabelOn", label: "Outline", type: "switch", def: true },
    { id: "rlabelOutline", label: "Outline colour", type: "color", def: "#ffffff" },
    { id: "rlabelWeight", label: "Outline weight (px)", type: "number", def: 1 },
    { id: "nlabel", group: "Community names", label: "Text colour", type: "color", def: "#001e3c" },
    { id: "nlabelOn", label: "Outline", type: "switch", def: true },
    { id: "nlabelOutline", label: "Outline colour", type: "color", def: "#ffffff" },
    { id: "nlabelWeight", label: "Outline weight (px)", type: "number", def: 1 }
  ];
  var mapStyle = loadMapStyle();
  function loadMapStyle() {
    var out = {}, saved = {};
    try { saved = JSON.parse(localStorage.getItem(MAP_STYLE_KEY)) || {}; } catch (err) { /* storage unavailable */ }
    var params = new URLSearchParams(location.search);
    MAP_STYLE.forEach(function (m) {
      var v = params.has("m_" + m.id) ? params.get("m_" + m.id) : saved[m.id];
      if (m.type === "switch") {
        out[m.id] = v === undefined ? m.def : (v === true || v === "1" || v === 1);
      } else if (m.type === "color") {
        if (params.has("m_" + m.id) && /^[0-9a-f]{6}$/i.test(v)) v = "#" + v; // links carry hex without the #
        out[m.id] = /^#[0-9a-f]{6}$/i.test(v || "") ? v.toLowerCase() : m.def;
      } else {
        v = parseFloat(v);
        out[m.id] = isFinite(v) && v >= 0 && v <= 12 ? v : m.def;
      }
    });
    return out;
  }
  function saveMapStyle() {
    try { localStorage.setItem(MAP_STYLE_KEY, JSON.stringify(mapStyle)); } catch (err) { /* storage unavailable */ }
  }

  function loadOptions() {
    var out = {};
    OPTIONS.forEach(function (o) { out[o.id] = o.initial; });
    try { Object.assign(out, JSON.parse(localStorage.getItem(OPTIONS_KEY)) || {}); } catch (err) { /* storage unavailable */ }
    var params = new URLSearchParams(location.search);
    OPTIONS.forEach(function (o) { if (params.has(o.id)) out[o.id] = params.get(o.id) === "1"; });
    return out;
  }
  function saveOptions() {
    try { localStorage.setItem(OPTIONS_KEY, JSON.stringify(options)); } catch (err) { /* storage unavailable */ }
  }
  function optionsLink() {
    var url = new URL(location.href);
    OPTIONS.forEach(function (o) { url.searchParams.set(o.id, options[o.id] ? "1" : "0"); });
    if (options.customMap) MAP_STYLE.forEach(function (m) { url.searchParams.set("m_" + m.id, m.type === "color" ? mapStyle[m.id].slice(1) : m.type === "switch" ? (mapStyle[m.id] ? "1" : "0") : String(mapStyle[m.id])); });
    return url.toString();
  }

  // Two panels share this code: Shift + O (layout options) and Shift + C (colour options).
  function panelEl(kind) { return kind === "colours" ? el.colours : el.options; }
  function renderPanel(kind) {
    var colours = kind === "colours";
    panelEl(kind).innerHTML =
      '<div class="options-head"><h2 id="' + kind + '-title">' + (colours ? "Colour options" : "Prototype options") + "</h2>" +
      '<button type="button" data-options="close" aria-label="Close">' + icon("close") + "</button></div>" +
      '<ul class="options-list">' + OPTIONS.filter(function (o) { return (o.panel || "options") === kind; }).map(function (o) {
        // An option that builds on another (set with requires) is greyed out until that one is on.
        var off = o.requires && !options[o.requires];
        return '<li><label class="option-row' + (off ? " disabled" : "") + '"><span class="option-text"><strong>' + esc(o.label) + "</strong><small>" + esc(o.description) + "</small></span>" +
          '<input type="checkbox" role="switch" data-option="' + o.id + '"' + (options[o.id] ? " checked" : "") + (off ? " disabled" : "") + '><span class="switch" aria-hidden="true"></span></label></li>';
      }).join("") + "</ul>" +
      (colours && options.customMap ? mapStyleHtml() : "") +
      '<div class="options-foot"><button type="button" data-options="copy">Copy link with these options</button><small>Shift + ' + (colours ? "C" : "O") + " to show or hide</small></div>";
  }
  function mapStyleHtml() {
    return '<div class="map-style"><div class="map-style-head"><strong>Custom colours</strong><button type="button" data-options="reset-map">Reset</button></div>' +
      MAP_STYLE.map(function (m) {
        var v = mapStyle[m.id], head = m.group ? '<div class="ms-group">' + m.group + "</div>" : "";
        if (m.type === "switch") {
          return head + '<label class="ms-row"><span>' + m.label + '</span><input type="checkbox" role="switch" data-mapstyle="' + m.id + '"' + (v ? " checked" : "") + '><span class="switch" aria-hidden="true"></span></label>';
        }
        if (m.type === "number") {
          return head + '<label class="ms-row"><span>' + m.label + '</span><input type="number" data-mapstyle="' + m.id + '" min="0" max="12" step="0.5" value="' + v + '"></label>';
        }
        return head + '<label class="ms-row"><span>' + m.label + '</span><span class="ms-pick"><input type="text" class="ms-hex" data-mapstyle-hex="' + m.id + '" value="' + v + '" maxlength="7" spellcheck="false" aria-label="' + m.label + ' hex code">' +
          '<input type="color" data-mapstyle="' + m.id + '" value="' + v + '"></span></label>';
      }).join("") + "</div>";
  }
  function togglePanel(kind, show) {
    var node = panelEl(kind);
    show = show === undefined ? node.hidden : show;
    if (show) renderPanel(kind);
    node.hidden = !show;
    if (show) node.querySelector("input").focus();
  }
  function wirePanel(node, kind) {
    node.addEventListener("change", function (e) {
      var id = e.target.dataset.option;
      if (!id) return;
      options[id] = e.target.checked;
      // The colour options are alternatives: turning one on turns the others off.
      if (e.target.checked && id === "rcPalette") { options.regionColours = false; options.customMap = false; }
      if (e.target.checked && id === "regionColours") { options.rcPalette = false; options.customMap = false; }
      if (e.target.checked && id === "customMap") { options.rcPalette = false; options.regionColours = false; }
      saveOptions();
      applyOptions();
      if (id === "classicProfile" && state.view === "profile") render(); // the profile's markup differs between layouts
      renderPanel(kind);
      var again = node.querySelector('[data-option="' + id + '"]');
      if (again) again.focus();
    });
    // Pickers, hex boxes and weight boxes apply live as they change, without redrawing the panel (which would drop focus).
    node.addEventListener("input", function (e) {
      var id = e.target.dataset.mapstyle || e.target.dataset.mapstyleHex;
      if (!id) return;
      var m = MAP_STYLE.filter(function (x) { return x.id === id; })[0], v = e.target.value.trim();
      if (m.type === "switch") {
        v = e.target.checked;
      } else if (m.type === "color") {
        if (v.charAt(0) !== "#") v = "#" + v;
        if (!/^#[0-9a-f]{6}$/i.test(v)) return; // wait until the hex code is complete
        v = v.toLowerCase();
        var other = node.querySelector(e.target.dataset.mapstyle ? '[data-mapstyle-hex="' + id + '"]' : '[data-mapstyle="' + id + '"]');
        if (other && other !== e.target) other.value = v;
      } else {
        v = parseFloat(v);
        if (!isFinite(v) || v < 0 || v > 12) return;
      }
      mapStyle[id] = v;
      saveMapStyle();
      applyOptions();
    });
    node.addEventListener("click", function (e) {
      var t = e.target.closest("[data-options]");
      if (!t) return;
      if (t.dataset.options === "reset-map") {
        MAP_STYLE.forEach(function (m) { mapStyle[m.id] = m.def; });
        saveMapStyle();
        applyOptions();
        renderPanel(kind);
      }
      if (t.dataset.options === "close") togglePanel(kind, false);
      if (t.dataset.options === "copy") {
        var link = optionsLink();
        if (navigator.clipboard) navigator.clipboard.writeText(link).then(function () { toast("Link copied"); }, function () { toast(link); });
        else toast(link);
      }
    });
  }
  wirePanel(el.options, "options");
  wirePanel(el.colours, "colours");
  function showRegionVariant() {
    var variant = options.ngLands ? "ngLands" : "poster"; // option "Goldfields takes in the NG lands"
    el.stage.querySelectorAll(".regions").forEach(function (g) { g.style.display = g.dataset.variant === variant ? "" : "none"; });
  }

  function applyOptions() {
    showRegionVariant();
    // The two colour options are alternatives; if both are somehow on (e.g. from a link), the RC palette wins.
    // Custom map colours beat the two presets; the pickers set CSS variables on the map and the stage.
    var custom = !!options.customMap;
    var palette = !custom && !!options.rcPalette, pale = !custom && !!options.regionColours && !palette;
    var mapEl = document.getElementById("map");
    el.stage.classList.toggle("custom-map", custom);
    mapEl.classList.toggle("custom-map", custom);
    // A name's outline is off when its switch is off or its weight is 0 (a 0px shadow would still leave a faint fringe).
    mapEl.classList.toggle("no-rlabel-outline", custom && (!mapStyle.rlabelOn || mapStyle.rlabelWeight === 0));
    mapEl.classList.toggle("no-nlabel-outline", custom && (!mapStyle.nlabelOn || mapStyle.nlabelWeight === 0));
    MAP_STYLE.forEach(function (m) {
      if (m.type === "switch") return;
      var val = m.type === "number" ? mapStyle[m.id] + "px" : mapStyle[m.id]; // CSS variables --cm-<id> (see .custom-map in styles.css)
      if (custom) { el.stage.style.setProperty("--cm-" + m.id, val); mapEl.style.setProperty("--cm-" + m.id, val); }
      else { el.stage.style.removeProperty("--cm-" + m.id); mapEl.style.removeProperty("--cm-" + m.id); }
    });
    el.stage.classList.toggle("region-colours", pale);
    document.getElementById("map").classList.toggle("region-colours", pale || palette); // the sea changes colour too
    el.stage.classList.toggle("rc-palette", palette);
    document.getElementById("map").classList.toggle("rc-palette", palette);
    el.panel.classList.toggle("layout-classic", !!options.classicProfile);
  }

  // ---------- Start ----------
  drawOutline();
  applyOptions();
  // Name labels are placed using measured text widths, so re-place them once the brand font has loaded.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { renderMarkers(); });
  render();
  fitState();
  routeFromHash();
})();
