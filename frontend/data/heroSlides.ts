export type HeroSlide = {
  image: string;
  title: string;
  subtitle: string;
  durationMs?: number;
  objectFit?: "cover" | "contain" | "fill";
};



export const heroSlides: HeroSlide[] = [
  {
    image: "/BS_assets/discountImage.jpeg",
    title: "Discount on products",
    subtitle: "Discount for Indian users",
    durationMs: 15000,
    objectFit: "fill",
  },
  {
    image: "/BS_assets/HS1.jpg",
    title: "Dermatologist Tested Skincare",
    subtitle: "Formulated for Indian skin",
  },
  {
    image: "/BS_assets/HS2.jpg",
    title: "Minimal. Effective. Honest.",
    subtitle: "Only what your skin needs",
  },
  {
    image: "/BS_assets/HS3.jpg",
    title: "Science Backed Formulas",
    subtitle: "No unnecessary additives",
  },
  {
    image: "/BS_assets/HS4.jpg",
    title: "Science Backed Formulas",
    subtitle: "No unnecessary additives",
  },
  {
    image: "/BS_assets/HS5.jpg",
    title: "Science Backed Formulas",
    subtitle: "No unnecessary additives",
  },
 
];
