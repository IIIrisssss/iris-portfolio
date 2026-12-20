// Frame numbers also identify the original 1920 × 1080 Figma artboards.
// The exported photos extend slightly outside the artboards in some frames.
export const boardSets = {
  looppp: [
    { frame: 32, alt: "LOOPPP — What if plastic could be turned into food?" },
    { frame: 33, alt: "Research into plastic waste and a speculative food cycle" },
    { frame: 34, alt: "Plasworm sketches, anatomy and 3D character studies" },
    { frame: 35, alt: "Storyboards, the LOOPPP concept and visual identity" },
    { frame: 36, alt: "Tableware, food prototypes and physical models" },
    { frame: 37, alt: "The LOOPPP dining environment" },
    { frame: 38, alt: "Map, posters, adoption certificates and packaging" },
  ],
  "appliance-monsters": [
    { frame: 27, alt: "When do the appliance monsters appear? — interactive 3D design" },
    { frame: 28, alt: "Folklore, human relationships with appliances and concept development" },
    { frame: 29, alt: "Felt experiments, samples and appliance collages" },
    { frame: 30, alt: "3D models and interaction design for the four creatures" },
    { frame: 31, alt: "The rendered appliance monsters in their miniature city" },
  ],
};

export type BoardSet = keyof typeof boardSets;
