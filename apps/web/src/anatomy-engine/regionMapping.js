
import { entries } from "./content";

const normalize = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

/*
 * Explicit mappings use actual GLB mesh names from skeleton.json.
 * Do not replace these with guessed or partial name matching.
 */
const REGION_TO_MESHES = {
  right_knee: {
    layer: "skeleton",
    meshes: [
      "Femur.r",
      "Patella.r",
      "Tibia.r",
      "Fibula.r",
    ],
  },

  left_knee: {
    layer: "skeleton",
    meshes: [
      "Femur.l",
      "Patella.l",
      "Tibia.l",
      "Fibula.l",
    ],
  },

  lower_back: {
    layer: "skeleton",
    meshes: [
      "Vertebra L1",
      "Vertebra L2",
      "Vertebra L3",
      "Vertebra L4",
      "Vertebra L5",
    ],
  },

  lumbar_spine: {
    layer: "skeleton",
    meshes: [
      "Vertebra L1",
      "Vertebra L2",
      "Vertebra L3",
      "Vertebra L4",
      "Vertebra L5",
    ],
  },

  neck: {
    layer: "skeleton",
    meshes: [
      "Atlas (C1)",
      "Axis (C2)",
      "Vertebra C3",
      "Vertebra C4",
      "Vertebra C5",
      "Vertebra C6",
      "Vertebra C7",
    ],
  },

  cervical_spine: {
    layer: "skeleton",
    meshes: [
      "Atlas (C1)",
      "Axis (C2)",
      "Vertebra C3",
      "Vertebra C4",
      "Vertebra C5",
      "Vertebra C6",
      "Vertebra C7",
    ],
  },

  thoracic_spine: {
    layer: "skeleton",
    meshes: [
      "Vertebra T1",
      "Vertebra T2",
      "Vertebra T3",
      "Vertebra T4",
      "Vertebra T5",
      "Vertebra T6",
      "Vertebra T7",
      "Vertebra T8",
      "Vertebra T9",
      "Vertebra T10",
      "Vertebra T11",
      "Vertebra T12",
    ],
  },
};

function getMeshSide(meshName = "") {
  if (/\.l$/i.test(meshName)) return "left";
  if (/\.r$/i.test(meshName)) return "right";

  if (/^left[\s_-]/i.test(meshName)) return "left";
  if (/^right[\s_-]/i.test(meshName)) return "right";

  return "center";
}

function matchesSide(meshName, requestedSide) {
  const meshSide = getMeshSide(meshName);

  switch (requestedSide) {
    case "left":
      return meshSide === "left";

    case "right":
      return meshSide === "right";

    case "both":
      return meshSide === "left" || meshSide === "right";

    case "center":
      return meshSide === "center";

    case "unknown":
    case undefined:
    case null:
      // Avoid highlighting paired structures when the side is unknown.
      return meshSide === "center";

    default:
      return false;
  }
}

function getExplicitMapping(region) {
  const possibleIds = [
    region.regionId,
    region.name,
  ]
    .filter(Boolean)
    .map(normalize);

  for (const id of possibleIds) {
    const mapping = REGION_TO_MESHES[id];

    if (mapping) return mapping;
  }

  return null;
}

/*
 * Conservative fallback:
 * Only exact structure ID, medical name, common name,
 * or exact GLB mesh name matches are accepted.
 */
function getExactEntryMeshes(region) {
  const terms = [
    region.regionId,
    region.name,
    ...(region.matches || []),
  ]
    .filter(Boolean)
    .map(normalize);

  const matchingEntries = entries.filter((entry) => {
    if (region.layer && entry.layer !== region.layer) {
      return false;
    }

    const entryTerms = [
      entry.id,
      entry.medical,
      entry.common,
      ...(entry.match || []),
    ]
      .filter(Boolean)
      .map(normalize);

    return terms.some((term) => entryTerms.includes(term));
  });

  return matchingEntries.flatMap((entry) => entry.match || []);
}

export function mapBodyRegionsToMeshes(regions = []) {
  const highlightedMeshes = new Set();

  for (const region of regions) {
    if (
      !region ||
      region.status !== "affected"
    ) {
      continue;
    }

    const side = region.side || "unknown";

    if (
      !["left", "right", "both", "center", "unknown"].includes(side)
    ) {
      continue;
    }

    const explicitMapping = getExplicitMapping(region);

    let meshNames = [];

    if (explicitMapping) {
      if (
        region.layer &&
        explicitMapping.layer !== region.layer
      ) {
        continue;
      }

      meshNames = explicitMapping.meshes;
    } else {
      meshNames = getExactEntryMeshes(region);
    }

    for (const meshName of meshNames) {
      if (matchesSide(meshName, side)) {
        highlightedMeshes.add(meshName);
      }
    }
  }

  return [...highlightedMeshes];
}
