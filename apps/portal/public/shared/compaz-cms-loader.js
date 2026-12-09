/**
 * CompaZ Academy Fallback-First CMS Loader
 *
 * Zero-dependency ES5/IIFE script shared across static academies.
 * Exposes `window.CompaZCmsLoader`:
 *   - loadRealmContent(realmKey, options)
 *   - mergeSlgStages(staticStages, cmsResult)
 *   - mergeDeepGuides(staticGuides, cmsResult)
 *
 * Design guarantee: NEVER throws and NEVER blocks academy startup.
 * If the CMS API is offline, slow (>2500ms), returns non-2xx, or has no
 * published overrides, every method resolves/returns cleanly in fallback mode.
 */
(function (global) {
  "use strict";

  var DEFAULT_TIMEOUT_MS = 2500;
  var PROD_API_ORIGIN = "https://www.compazplay.com";

  function isPlainObject(val) {
    return val !== null && typeof val === "object" && !Array.isArray(val);
  }

  function shallowClone(obj) {
    var out = {};
    if (!isPlainObject(obj)) return out;
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      out[keys[i]] = obj[keys[i]];
    }
    return out;
  }

  function resolveApiBase(options) {
    if (options && typeof options.apiBase === "string") {
      return options.apiBase.replace(/\/+$/, "");
    }
    try {
      var loc = global && global.location ? global.location : null;
      var host = loc && loc.hostname ? String(loc.hostname).toLowerCase() : "";
      if (
        host === "localhost" ||
        host === "127.0.0.1" ||
        host === "compazplay.com" ||
        host === "www.compazplay.com"
      ) {
        return "";
      }
    } catch (_err) {
      // ignore location access errors
    }
    return PROD_API_ORIGIN;
  }

  function emptyResult(ok) {
    return {
      ok: Boolean(ok),
      items: [],
      byUnitKey: {},
      fallback: true,
    };
  }

  function getItemUnitKey(item) {
    if (!isPlainObject(item)) return "";
    var key =
      item.unit_key ||
      item.unitKey ||
      item.stage_id ||
      item.stageId ||
      item.slug ||
      item.id;
    return typeof key === "string" ? key.trim() : "";
  }

  function getItemContentType(item) {
    if (!isPlainObject(item)) return "";
    var t = item.content_type || item.contentType || item.type;
    return typeof t === "string" ? t.trim().toLowerCase() : "";
  }

  function isPublishedItem(item) {
    if (!isPlainObject(item)) return false;
    if (typeof item.status === "undefined" || item.status === null) {
      return true;
    }
    return String(item.status).toLowerCase() === "published";
  }

  function extractPayload(item) {
    if (!isPlainObject(item)) return {};
    var nested =
      (isPlainObject(item.payload) && item.payload) ||
      (isPlainObject(item.content_json) && item.content_json) ||
      (isPlainObject(item.body_json) && item.body_json) ||
      (isPlainObject(item.data) && item.data) ||
      null;
    if (!nested) return item;
    var merged = shallowClone(item);
    var keys = Object.keys(nested);
    for (var i = 0; i < keys.length; i++) {
      merged[keys[i]] = nested[keys[i]];
    }
    return merged;
  }

  function normalizeItems(rawData) {
    var rawList = [];
    if (Array.isArray(rawData)) {
      rawList = rawData;
    } else if (isPlainObject(rawData)) {
      if (Array.isArray(rawData.items)) {
        rawList = rawData.items;
      } else if (Array.isArray(rawData.contents)) {
        rawList = rawData.contents;
      } else if (Array.isArray(rawData.data)) {
        rawList = rawData.data;
      }
    }

    var published = [];
    var byUnitKey = {};
    for (var i = 0; i < rawList.length; i++) {
      var item = rawList[i];
      if (!isPublishedItem(item)) continue;
      published.push(item);
      var unitKey = getItemUnitKey(item);
      if (unitKey && !byUnitKey[unitKey]) {
        byUnitKey[unitKey] = item;
      }
    }

    return {
      ok: true,
      items: published,
      byUnitKey: byUnitKey,
      fallback: published.length === 0,
    };
  }

  /**
   * Fetches published CMS overrides for a realm with a 2500ms AbortController timeout.
   * Always resolves to `{ ok, items, byUnitKey, fallback }`.
   */
  function loadRealmContent(realmKey, options) {
    var opts = isPlainObject(options) ? options : {};
    if (typeof Promise === "undefined") {
      return {
        then: function (cb) {
          if (typeof cb === "function") cb(emptyResult(false));
        },
      };
    }

    if (typeof realmKey !== "string" || !realmKey.trim()) {
      return Promise.resolve(emptyResult(false));
    }

    var fetchFn =
      typeof opts.fetch === "function"
        ? opts.fetch
        : typeof global.fetch === "function"
          ? global.fetch.bind(global)
          : null;

    if (!fetchFn) {
      return Promise.resolve(emptyResult(false));
    }

    var timeoutMs =
      typeof opts.timeoutMs === "number" && opts.timeoutMs > 0
        ? opts.timeoutMs
        : DEFAULT_TIMEOUT_MS;
    var apiBase = resolveApiBase(opts);
    var url = apiBase + "/api/cms/" + encodeURIComponent(realmKey.trim());

    var controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    var timerId = null;

    var fetchOptions = {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" },
    };
    if (controller) {
      fetchOptions.signal = controller.signal;
    }

    return new Promise(function (resolve) {
      var settled = false;
      function finish(result) {
        if (settled) return;
        settled = true;
        if (timerId !== null) {
          clearTimeout(timerId);
          timerId = null;
        }
        resolve(result);
      }

      timerId = setTimeout(function () {
        if (controller) {
          try {
            controller.abort();
          } catch (_abortErr) {
            // ignore abort error
          }
        }
        finish(emptyResult(false));
      }, timeoutMs);

      try {
        Promise.resolve(fetchFn(url, fetchOptions))
          .then(function (res) {
            if (!res || !res.ok) {
              finish(emptyResult(false));
              return;
            }
            return res.json().then(
              function (data) {
                finish(normalizeItems(data));
              },
              function () {
                finish(emptyResult(false));
              }
            );
          })
          .catch(function () {
            finish(emptyResult(false));
          });
      } catch (_syncErr) {
        finish(emptyResult(false));
      }
    });
  }

  function buildTypedLookup(cmsResult, targetType) {
    var map = {};
    if (!isPlainObject(cmsResult)) return map;

    if (Array.isArray(cmsResult.items)) {
      for (var i = 0; i < cmsResult.items.length; i++) {
        var item = cmsResult.items[i];
        if (!isPublishedItem(item)) continue;
        var cType = getItemContentType(item);
        if (cType && cType !== targetType) continue;
        var key = getItemUnitKey(item);
        if (key) {
          map[key] = item;
        }
      }
    }

    if (isPlainObject(cmsResult.byUnitKey)) {
      var unitKeys = Object.keys(cmsResult.byUnitKey);
      for (var j = 0; j < unitKeys.length; j++) {
        var uk = unitKeys[j];
        if (map[uk]) continue;
        var entry = cmsResult.byUnitKey[uk];
        if (!isPublishedItem(entry)) continue;
        var entryType = getItemContentType(entry);
        if (entryType && entryType !== targetType) continue;
        map[uk] = entry;
      }
    }

    return map;
  }

  function mergeChoiceList(staticChoices, overrideChoices) {
    if (!Array.isArray(overrideChoices) || overrideChoices.length === 0) {
      return Array.isArray(staticChoices) ? staticChoices.slice() : staticChoices;
    }
    var base = Array.isArray(staticChoices) ? staticChoices : [];
    var result = [];
    for (var i = 0; i < overrideChoices.length; i++) {
      var over = overrideChoices[i];
      var orig = i < base.length && isPlainObject(base[i]) ? base[i] : null;
      if (isPlainObject(over)) {
        var merged = orig ? shallowClone(orig) : {};
        var keys = Object.keys(over);
        for (var k = 0; k < keys.length; k++) {
          if (typeof over[keys[k]] !== "undefined") {
            merged[keys[k]] = over[keys[k]];
          }
        }
        result.push(merged);
      } else if (orig) {
        result.push(shallowClone(orig));
      }
    }
    return result;
  }

  /**
   * Non-destructively merges published `slg_stage` CMS overrides onto static stages.
   * Preserves all unmodified static fields, steps, and choices.
   */
  function mergeSlgStages(staticStages, cmsResult) {
    if (!Array.isArray(staticStages)) return [];
    var lookup = buildTypedLookup(cmsResult, "slg_stage");
    var hasLookupKeys = Object.keys(lookup).length > 0;

    var out = [];
    for (var i = 0; i < staticStages.length; i++) {
      var stage = staticStages[i];
      if (!isPlainObject(stage)) {
        out.push(stage);
        continue;
      }
      var cloned = shallowClone(stage);
      if (!hasLookupKeys) {
        out.push(cloned);
        continue;
      }

      var stageKey = stage.id || stage.unit_key || stage.unitKey || stage.slug || "";
      var cmsItem = stageKey ? lookup[stageKey] : null;
      if (!cmsItem) {
        out.push(cloned);
        continue;
      }

      var ov = extractPayload(cmsItem);

      if (typeof ov.title === "string" && ov.title.trim()) {
        cloned.title = ov.title;
        if (typeof cloned.name === "string" && typeof ov.name !== "string") {
          cloned.name = ov.title;
        }
      }
      if (typeof ov.name === "string" && ov.name.trim()) {
        cloned.name = ov.name;
      }
      if (typeof ov.briefing === "string" && ov.briefing.trim()) {
        cloned.briefing = ov.briefing;
        if (typeof cloned.subtitle === "string" && typeof ov.subtitle !== "string") {
          cloned.subtitle = ov.briefing;
        }
      }
      if (typeof ov.subtitle === "string" && ov.subtitle.trim()) {
        cloned.subtitle = ov.subtitle;
      }
      if (typeof ov.mentorDialogue !== "undefined" && ov.mentorDialogue !== null) {
        cloned.mentorDialogue = ov.mentorDialogue;
      }

      // Apply overrides onto `steps` format (used by docker/sw/data/git/python SLG academies)
      if (Array.isArray(stage.steps)) {
        var clonedSteps = [];
        for (var s = 0; s < stage.steps.length; s++) {
          clonedSteps.push(isPlainObject(stage.steps[s]) ? shallowClone(stage.steps[s]) : stage.steps[s]);
        }

        if (typeof ov.mentorDialogue === "string" && ov.mentorDialogue.trim()) {
          for (var d1 = 0; d1 < clonedSteps.length; d1++) {
            if (clonedSteps[d1] && clonedSteps[d1].type === "dialogue") {
              clonedSteps[d1].text = ov.mentorDialogue;
              break;
            }
          }
        } else if (Array.isArray(ov.mentorDialogue)) {
          var diagIdx = 0;
          for (var d2 = 0; d2 < clonedSteps.length && diagIdx < ov.mentorDialogue.length; d2++) {
            if (clonedSteps[d2] && clonedSteps[d2].type === "dialogue") {
              var line = ov.mentorDialogue[diagIdx];
              if (typeof line === "string" && line.trim()) {
                clonedSteps[d2].text = line;
              } else if (isPlainObject(line) && typeof line.text === "string") {
                clonedSteps[d2].text = line.text;
              }
              diagIdx++;
            }
          }
        }

        if (Array.isArray(ov.choices) && ov.choices.length > 0) {
          for (var c = 0; c < clonedSteps.length; c++) {
            if (clonedSteps[c] && clonedSteps[c].type === "decision") {
              clonedSteps[c].choices = mergeChoiceList(clonedSteps[c].choices, ov.choices);
              if (typeof ov.prompt === "string" && ov.prompt.trim()) {
                clonedSteps[c].prompt = ov.prompt;
              }
              break;
            }
          }
        } else if (typeof ov.prompt === "string" && ov.prompt.trim()) {
          for (var p = 0; p < clonedSteps.length; p++) {
            if (clonedSteps[p] && clonedSteps[p].type === "decision") {
              clonedSteps[p].prompt = ov.prompt;
              break;
            }
          }
        }

        cloned.steps = clonedSteps;
      }

      if (Array.isArray(ov.choices) && ov.choices.length > 0) {
        if (Array.isArray(stage.choices) || !Array.isArray(stage.steps)) {
          cloned.choices = mergeChoiceList(stage.choices, ov.choices);
        }
      }

      out.push(cloned);
    }

    return out;
  }

  function applyGuideOverride(guide, cmsItem) {
    var cloned = isPlainObject(guide) ? shallowClone(guide) : {};
    var ov = extractPayload(cmsItem);

    if (typeof ov.title === "string" && ov.title.trim()) {
      cloned.title = ov.title;
    }
    if (typeof ov.subtitle === "string" && ov.subtitle.trim()) {
      cloned.subtitle = ov.subtitle;
    }
    if (typeof ov.desc === "string" && ov.desc.trim()) {
      cloned.desc = ov.desc;
    } else if (typeof ov.summary === "string" && ov.summary.trim()) {
      cloned.summary = ov.summary;
      if (typeof cloned.desc === "string") {
        cloned.desc = ov.summary;
      }
    }
    if (typeof ov.badge === "string" && ov.badge.trim()) {
      cloned.badge = ov.badge;
    }
    if (typeof ov.href === "string" && ov.href.trim()) {
      cloned.href = ov.href;
    } else if (typeof ov.resourceUrl === "string" && ov.resourceUrl.trim()) {
      cloned.href = ov.resourceUrl;
    }

    var md =
      (typeof ov.markdown === "string" && ov.markdown) ||
      (typeof ov.body_md === "string" && ov.body_md) ||
      (typeof ov.bodyMarkdown === "string" && ov.bodyMarkdown) ||
      "";
    if (md) {
      cloned.markdown = md;
      cloned.body_md = md;
    }

    var html =
      (typeof ov.html === "string" && ov.html) ||
      (typeof ov.body_html === "string" && ov.body_html) ||
      (typeof ov.bodyHtml === "string" && ov.bodyHtml) ||
      "";
    if (html) {
      cloned.html = html;
      cloned.body_html = html;
    }

    if (typeof ov.content === "string" && ov.content) {
      cloned.content = ov.content;
      if (!cloned.markdown && !cloned.html) {
        cloned.markdown = ov.content;
      }
    }

    return cloned;
  }

  /**
   * Non-destructively merges published `deep_guide` Markdown/HTML overrides
   * onto matching guide keys (supports both Array and Object map inputs).
   */
  function mergeDeepGuides(staticGuides, cmsResult) {
    var lookup = buildTypedLookup(cmsResult, "deep_guide");
    var hasLookupKeys = Object.keys(lookup).length > 0;

    if (Array.isArray(staticGuides)) {
      var arrOut = [];
      for (var i = 0; i < staticGuides.length; i++) {
        var g = staticGuides[i];
        if (!isPlainObject(g)) {
          arrOut.push(g);
          continue;
        }
        var gKey = g.id || g.key || g.unit_key || g.unitKey || g.slug || g.num || "";
        var match = hasLookupKeys && gKey ? lookup[gKey] : null;
        arrOut.push(match ? applyGuideOverride(g, match) : shallowClone(g));
      }
      return arrOut;
    }

    if (isPlainObject(staticGuides)) {
      var objOut = {};
      var keys = Object.keys(staticGuides);
      for (var j = 0; j < keys.length; j++) {
        var k = keys[j];
        var entry = staticGuides[k];
        var cmsMatch = hasLookupKeys ? lookup[k] : null;
        if (cmsMatch && isPlainObject(entry)) {
          objOut[k] = applyGuideOverride(entry, cmsMatch);
        } else if (cmsMatch && typeof entry === "string") {
          var ov = extractPayload(cmsMatch);
          objOut[k] =
            (typeof ov.html === "string" && ov.html) ||
            (typeof ov.body_html === "string" && ov.body_html) ||
            (typeof ov.markdown === "string" && ov.markdown) ||
            (typeof ov.body_md === "string" && ov.body_md) ||
            (typeof ov.content === "string" && ov.content) ||
            entry;
        } else {
          objOut[k] = isPlainObject(entry) ? shallowClone(entry) : entry;
        }
      }
      return objOut;
    }

    return staticGuides;
  }

  var api = {
    loadRealmContent: loadRealmContent,
    mergeSlgStages: mergeSlgStages,
    mergeDeepGuides: mergeDeepGuides,
  };

  if (global) {
    global.CompaZCmsLoader = api;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this);
