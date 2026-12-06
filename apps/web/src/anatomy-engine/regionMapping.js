
import { entries } from "./content";

const normalize = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const SIDE_SUFFIX = {
  left: ".l",
  right: ".r",
};

function getEntryTerms(entry) {
  return [
    entry.id,
    entry.medical,
    entry.common,
    entry.category,
    ...(entry.match || []),
  ]
    .filter(Boolean)
    .map(normalize);
}

function regionMatchesEntry(region, entry) {
  const regionTerms = [
    region.regionId,
    region.name,
    ...(region.matches || []),
  ]
    .filter(Boolean)
    .map(normalize);

  const entryTerms = getEntryTerms(entry);

  return regionTerms.some((regionTerm) =>
    entryTerms.some(
      (entryTerm) =>
        entryTerm === regionTerm ||
        (
          regionTerm.length >= 5 &&
          entryTerm.length >= 5 &&
          (
            entryTerm.includes(regionTerm) ||
            regionTerm.includes(entryTerm)
          )
        )
    )
  );
}

export function mapBodyRegionsToMeshes(regions = []) {
  const meshNames = new Set();

  for (const region of regions) {
    if (
      region.status !== "affected" ||
      !region.layer ||
      !region.side
    ) {
      continue;
    }

    const matchingEntries = entries.filter(
      (entry) =>
        entry.layer === region.layer &&
        regionMatchesEntry(region, entry)
    );

    for (const entry of matchingEntries) {
      for (const meshName of entry.match || []) {
        const normalizedMesh = normalize(meshName);

        const meshSide = /\.l$/i.test(meshName)
          ? "left"
          : /\.r$/i.test(meshName)
            ? "right"
            : "unknown";

        if (
          region.side === "left" ||
          region.side === "right"
        ) {
          if (
            meshSide !== region.side &&
            meshSide !== "unknown"
          ) {
            continue;
          }

          if (meshSide === "unknown") {
            continue;
          }
        }

        if (region.side === "both" && meshSide === "unknown") {
          continue;
        }

        if (
          region.side === "center" &&
          meshSide !== "unknown"
        ) {
          continue;
        }

        meshNames.add(meshName);
      }
    }
  }

  return [...meshNames];
}
