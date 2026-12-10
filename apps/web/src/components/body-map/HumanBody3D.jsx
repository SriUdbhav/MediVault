
import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  Bounds,
  Center,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

import {
  makeTissueMaterial,
  addFiberAttribute,
  USES_FIBRE,
} from "../../anatomy-engine/materials";

import {
  entryFor,
  displayName,
} from "../../anatomy-engine/content";

import {
  mapBodyRegionsToMeshes,
} from "../../anatomy-engine/regionMapping";

import "./BodyMap.css";

const LAYERS = [
  { name: "skeleton", file: "/models/skeleton.glb" },
  { name: "organs", file: "/models/organs.glb" },
  { name: "arteries", file: "/models/arteries.glb" },
  { name: "veins", file: "/models/veins.glb" },
  { name: "nerves", file: "/models/nerves.glb" },
  { name: "muscles", file: "/models/muscles.glb" },
  { name: "skin", file: "/models/skin.glb" },
];

const REPRODUCTIVE =
  /reproduct|genital|penis|testis|testicle|scrot|prostat|seminal|sperm|epididym|ductus deferens|vas deferens|ejaculat|ovary|uterus|vagina|cervix/i;

const COLORS = {
  bone: "#e8dcc5",
  muscle: "#bd453d",
  artery: "#c92f38",
  vein: "#315fc4",
  nerve: "#e5c54a",
  organ: "#a75b4e",
};

const PROBLEM_COLOR = "#ff0808";
const PROBLEM_EMISSIVE = "#ff0000";

const normalizeMeshName = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

function createProblemMaterial(originalMaterial) {
  const createOne = (material) => {
    if (!material?.clone) return material;

    const highlighted = material.clone();

    if (highlighted.color) {
      highlighted.color.set(PROBLEM_COLOR);
    }

    if (highlighted.emissive) {
      highlighted.emissive.set(PROBLEM_EMISSIVE);
      highlighted.emissiveIntensity = 2.5;
    }

    highlighted.toneMapped = false;
    highlighted.transparent = false;
    highlighted.opacity = 1;

    if ("roughness" in highlighted) {
      highlighted.roughness = 0.45;
    }

    if ("metalness" in highlighted) {
      highlighted.metalness = 0;
    }

    highlighted.needsUpdate = true;

    return highlighted;
  };

  return Array.isArray(originalMaterial)
    ? originalMaterial.map(createOne)
    : createOne(originalMaterial);
}

function getAnatomyColor(layer, material, name) {
  if (layer === "skeleton") {
    return material === "Cartilage" ? "#bcdde3" : COLORS.bone;
  }

  if (layer === "muscles") {
    return material === "Tendon" ? "#eadfc8" : COLORS.muscle;
  }

  if (layer === "arteries") return COLORS.artery;
  if (layer === "veins") return COLORS.vein;
  if (layer === "nerves") return COLORS.nerve;

  if (layer === "organs") {
    if (/lung/i.test(name)) return "#e39a9a";
    if (/brain|cerebellum/i.test(name)) return "#e2b6ae";
    if (/heart|ventricle|atrium/i.test(name)) return "#a8303a";
    if (/intestin|stomach|colon|duodenum/i.test(name)) return "#e09a86";
    if (/liver/i.test(name)) return "#7b2d24";
    if (/kidney/i.test(name)) return "#8a3530";
    if (/pancreas/i.test(name)) return "#e8c07a";
  }

  if (layer === "skin") {
    if (material === "Garment") return "#d8dce5";
    if (material === "Nail") return "#efc6b8";
    return "#d6a07e";
  }

  return COLORS.organ;
}

function getTissue(layer, material, name) {
  if (layer === "skeleton") {
    return material === "Teeth"
      ? "teeth"
      : material === "Cartilage"
        ? "cartilage"
        : "bone";
  }

  if (layer === "muscles") {
    return material === "Tendon" ? "tendon" : "muscle";
  }

  if (layer === "arteries" || layer === "veins") return "vessel";
  if (layer === "nerves") return "nerve";

  if (layer === "skin") {
    if (material === "Garment") return "fabric";
    if (material === "Black") return "hair";
    if (material === "Skin") return "skin";
    return "plain";
  }

  if (layer === "organs") {
    if (material === "Lung") return "lung";
    if (/brain|cerebellum|lobe/i.test(material)) return "brain";
    if (/intestin|stomach|colon|duodenum/i.test(name)) return "gut";
    return "organ";
  }

  return "plain";
}

function shortText(value, fallback, maxLength = 85) {
  if (!value || typeof value !== "string") return fallback;

  const cleaned = value.replace(/\s+/g, " ").trim();

  if (cleaned.length <= maxLength) return cleaned;

  const shortened = cleaned.slice(0, maxLength);
  const lastSpace = shortened.lastIndexOf(" ");

  return `${shortened.slice(
    0,
    lastSpace > 35 ? lastSpace : maxLength
  ).trim()}…`;
}

function AnatomyLayer({
  layer,
  onSelect,
  highlightedMeshNames,
}) {
  const { scene } = useGLTF(
    layer.file,
    true,
    true,
    (loader) => {
      const draco = new DRACOLoader();
      draco.setDecoderPath("/draco/");
      loader.setDRACOLoader(draco);
    }
  );
  console.log("[TEST] AnatomyLayer loaded:", layer.name);
  const normalizedHighlightedNames = useMemo(
    () =>
      new Set(
        [...highlightedMeshNames].map(normalizeMeshName)
      ),
    [highlightedMeshNames]
  );

  const model = useMemo(() => {
    const clone = scene.clone(true);
    const materialCache = new Map();

    clone.traverse((object) => {
      if (!object.isMesh) return;

      const metadata =
        Object.keys(object.userData || {}).length
          ? object.userData
          : object.parent?.userData || {};

      const name =
        metadata.zname || object.name || "Anatomical structure";

      const originalMaterial = Array.isArray(object.material)
        ? object.material[0]
        : object.material;

      const materialName =
        metadata.zmat || originalMaterial?.name || "";

      if (REPRODUCTIVE.test(name)) {
        object.visible = false;
        return;
      }

      const color = getAnatomyColor(
        layer.name,
        materialName,
        name
      );

      const tissue = getTissue(
        layer.name,
        materialName,
        name
      );

      const key = `${color}-${tissue}`;

      if (!materialCache.has(key)) {
        const material = makeTissueMaterial(color, tissue);

        if (layer.name === "skin") {
          material.transparent = true;
          material.opacity = 0.12;
          material.depthWrite = false;
        }

        materialCache.set(key, material);
      }

      if (
        USES_FIBRE.has(tissue) &&
        !object.geometry.attributes.aFiber
      ) {
        addFiberAttribute(object.geometry);
      }

      object.material = materialCache.get(key);

      object.userData = {
        ...metadata,
        zname: name,
        zmat: materialName,
        layer: layer.name,
      };

      object.userData.baseMaterial = object.material;
      object.userData.problemMaterial = null;

      object.castShadow = true;
      object.receiveShadow = true;
      object.frustumCulled = false;
    });

    return clone;
  }, [scene, layer.name]);

  useEffect(() => {
    const matchedMeshes = [];
    const availableMeshes = [];

    model.traverse((object) => {
      if (!object.isMesh || !object.userData?.baseMaterial) {
        return;
      }

      const meshName =
        object.userData.zname || object.name;

      const normalizedName = normalizeMeshName(meshName);

      const affected =
        normalizedHighlightedNames.has(normalizedName);

      if (layer.name === "skeleton") {
        availableMeshes.push({
          objectName: object.name,
          zname: object.userData.zname,
          matched: affected,
        });
      }

      if (affected) {
        if (!object.userData.problemMaterial) {
          object.userData.problemMaterial =
            createProblemMaterial(
              object.userData.baseMaterial
            );
        }

        object.material = object.userData.problemMaterial;

        matchedMeshes.push(meshName);
      } else {
        object.material = object.userData.baseMaterial;
      }
    });

    if (layer.name === "skeleton") {
      console.log(
        "[MediVault] SKELETON MESHES:",
        availableMeshes
      );

      console.log(
        "[MediVault] MATCHED RED MESHES:",
        matchedMeshes
      );

      console.log(
        "[MediVault] EXPECTED MESHES:",
        [...highlightedMeshNames]
      );
    }
  }, [
    model,
    layer.name,
    highlightedMeshNames,
    normalizedHighlightedNames,
  ]);

  return (
    <primitive
      object={model}
      dispose={null}
      onClick={(event) => {
        event.stopPropagation();

        const object = event.object;

        const name =
          object.userData?.zname || object.name;

        const selectedLayer =
          object.userData?.layer || layer.name;

        if (!name || REPRODUCTIVE.test(name)) return;

        const entry = entryFor(name, selectedLayer);

        const part = {
          name: displayName(
            name,
            "medical",
            true,
            selectedLayer
          ),
          layer: selectedLayer,
          summary: shortText(
            entry?.summary,
            "Anatomical structure selected."
          ),
          function: shortText(
            entry?.function,
            "Supports normal body function."
          ),
          location: shortText(
            entry?.location,
            "Part of the human body."
          ),
          category: entry?.category || "Anatomy",
        };

        onSelect(part);
      }}
    />
  );
}

function AnatomyScene({
  onSelect,
  highlightedMeshNames,
}) {
  return (
    <Center>
      <group>
        {LAYERS.map((layer) => (
          <AnatomyLayer
            key={layer.name}
            layer={layer}
            onSelect={onSelect}
            highlightedMeshNames={highlightedMeshNames}
          />
        ))}
      </group>
    </Center>
  );
}

export default function HumanBody3D({
  onSelectRegion,
  highlightedRegions = [],
}) {
  const [selected, setSelected] = useState(null);

  const highlightedMeshNames = useMemo(() => {
    const regions = Array.isArray(highlightedRegions)
      ? highlightedRegions
      : [];

    return new Set(
      mapBodyRegionsToMeshes(regions)
    );
  }, [highlightedRegions]);

  useEffect(() => {
    console.log(
      "[MediVault] BODY REGIONS:",
      highlightedRegions
    );

    console.log(
      "[MediVault] HIGHLIGHTED MESHES:",
      [...highlightedMeshNames]
    );
  }, [highlightedRegions, highlightedMeshNames]);

  const handleSelect = (part) => {
    setSelected(part);
    onSelectRegion?.(part);
  };

  return (
    <section className="human-body-viewer">
      <div className="body-canvas-container">
        <Canvas
          camera={{ position: [0, 0, 4], fov: 35 }}
          dpr={[1, 1.5]}
          gl={{
            antialias: true,
            alpha: false,
          }}
        >
          <color
            attach="background"
            args={["#f1f4f8"]}
          />

          <ambientLight intensity={1.1} />

          <hemisphereLight
            args={["#ffffff", "#a99a89", 1.2]}
          />

          <directionalLight
            position={[3, 5, 5]}
            intensity={2}
          />

          <directionalLight
            position={[-4, 2, 3]}
            intensity={1}
          />

          <Suspense fallback={null}>
            <Bounds
              fit
              clip
              observe
              margin={1.15}
            >
              <AnatomyScene
                onSelect={handleSelect}
                highlightedMeshNames={highlightedMeshNames}
              />
            </Bounds>
          </Suspense>

          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.08}
            enablePan={false}
            enableZoom
            minDistance={1.5}
            maxDistance={9}
            minPolarAngle={0.1}
            maxPolarAngle={Math.PI - 0.1}
          />
        </Canvas>
      </div>

      <div className="body-viewer-footer">
        <span>Drag to rotate</span>
        <span>Scroll to zoom</span>
        <span>Click a structure to select</span>
      </div>

      {selected && (
        <div className="anatomy-selected-preview">
          <span className="selected-label">
            SELECTED STRUCTURE
          </span>

          <h4>{selected.name}</h4>

          <ul>
            <li>
              <strong>System:</strong> {selected.category}
            </li>

            <li>
              <strong>Location:</strong> {selected.location}
            </li>

            <li>
              <strong>Function:</strong> {selected.function}
            </li>
          </ul>
        </div>
      )}
    </section>
  );
}

LAYERS.forEach(({ file }) => useGLTF.preload(file));
