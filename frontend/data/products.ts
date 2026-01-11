export const products = [
  {
    slug: "hydra-boost-facial-kit",
    name: "Hydra Boost Facial Kit",
    price: "499",
    concern: "Dryness & Dehydrated Skin",
    images: ["/products/HBF_img.jpeg","/products/HBF_Back_img.jpeg","/Amez/h2.jpg", "/Amez/h3.jpg", "/Amez/h4.jpg","/Amez/h1.jpg", "/Amez/h5.jpg", "/Amez/h6.jpg", "/Amez/h7.jpg"],
    ratingStats: {
      average: 4.8,
      totalCount: 1248,
      distribution: { 5: 1099, 4: 87, 3: 32, 2: 15, 1: 15 }
    },
    featuredReview: {
      user: "Ananya S.",
      comment: "The 7-step process feels like a professional salon treatment right at my home. Visible hydration in one use.",
      date: "Verified Buyer"
    }
  },
  {
    slug: "korean-facial-kit",
    name: "Korean Facial Kit",
    price: "549",
    concern: "Glass Skin & Radiance",
    images: ["/products/KFK_img.jpeg","/products/KFK_Back_img.jpeg", "/Amez/k2.jpg", "/Amez/k3.jpg", "/Amez/k4.jpg","/Amez/k1.jpg", "/Amez/k5.jpg", "/Amez/k6.jpg", "/Amez/k7.jpg"],
    ratingStats: { average: 4.9, totalCount: 856, distribution: { 5: 780, 4: 50, 3: 15, 2: 5, 1: 6 } },
    featuredReview: { user: "Priya K.", comment: "Obsessed with the glaze gel step! My skin actually looks like glass.", date: "Verified Buyer" }
  },
  {
    slug: "citrus-surge-vitamin-c",
    name: "Citrus Surge Vitamin C",
    price: "449",
    concern: "Brightening & Dark Spots",
    images: ["/products/CSVC_img.jpeg", "/products/CSVC_Back_img.jpeg", "/Amez/c2.jpg", "/Amez/c3.jpg", "/Amez/c4.jpg","/Amez/c1.jpg", "/Amez/c5.jpg", "/Amez/c6.jpg", "/Amez/c7.jpg"],
    ratingStats: { average: 4.7, totalCount: 2105, distribution: { 5: 1800, 4: 200, 3: 50, 2: 30, 1: 25 } },
    featuredReview: { user: "Rahul M.", comment: "Finaly found a Vit C that doesn't irritate my skin. Highly recommended.", date: "Verified Buyer" }
  },
  {
    slug: "wedding-glow-therapy",
    name: "Wedding Glow Therapy",
    price: "699",
    concern: "Instant Bridal Radiance",
    images: ["/products/BGFK_img.jpeg","/products/BGFK_Back_img.jpeg", "/Amez/w2.jpg", "/Amez/w3.jpg", "/Amez/w4.jpg","/Amez/w1.jpg", "/Amez/w5.jpg", "/Amez/w6.jpg", "/Amez/w7.jpg"],
    ratingStats: { average: 5.0, totalCount: 432, distribution: { 5: 432, 4: 0, 3: 0, 2: 0, 1: 0 } },
    featuredReview: { user: "Sneha V.", comment: "Used this for my engagement. The glow was incredible and lasted 3 days!", date: "Verified Buyer" }
  },
  {
    slug: "ceramide-essential-repair",
    name: "Ceramide Essential Skin Repair",
    price: "599",
    concern: "Barrier Repair & Sensitive Skin",
    images: ["/products/10SF_img.jpeg","/products/10SF_Back_img.jpeg", "/Amez/n2.jpg", "/Amez/n3.jpg", "/Amez/n4.jpg","/Amez/n1.jpg", "/Amez/n5.jpg", "/Amez/n6.jpg", "/Amez/n7.jpg"],
    ratingStats: { average: 4.6, totalCount: 670, distribution: { 5: 500, 4: 100, 3: 40, 2: 20, 1: 10 } },
    featuredReview: { user: "Ishani P.", comment: "Best for post-peel recovery. My redness vanished overnight.", date: "Verified Buyer" }
  },
  {
    slug: "bubble-pop-facial-kit",
    name: "Bubble Pop Facial Kit",
    price: "499",
    concern: "Deep Pore Cleansing",
    images: ["/Amez/b1.jpg", "/Amez/b2.jpg", "/Amez/b3.jpg", "/Amez/b4.jpg", "/Amez/b5.jpg", "/Amez/b6.jpg", "/Amez/b7.jpg"],
    ratingStats: { average: 4.8, totalCount: 920, distribution: { 5: 800, 4: 80, 3: 20, 2: 10, 1: 10 } },
    featuredReview: { user: "Mehak T.", comment: "The bubbling sensation is so satisfying. Pores felt tight and clean.", date: "Verified Buyer" }
  }
];

// export const products = [
//   {
//     slug: "hydra-boost-facial-kit",
//     name: "Hydra Boost Facial Kit",
//     price: "499",
//     concern: "Dryness & Dehydrated Skin",
//     images: ["/Amez/h1.jpg", "/Amez/h2.jpg", "/Amez/h3.jpg", "/Amez/h4.jpg", "/Amez/h5.jpg", "/Amez/h6.jpg", "/Amez/h7.jpg"],
//   },
//   {
//     slug: "korean-facial-kit",
//     name: "Korean Facial Kit",
//     price: "549",
//     concern: "Glass Skin & Radiance",
//     images: ["/Amez/k1.jpg", "/Amez/k2.jpg", "/Amez/k3.jpg", "/Amez/k4.jpg", "/Amez/k5.jpg", "/Amez/k6.jpg", "/Amez/k7.jpg"],
//   },
//   {
//     slug: "citrus-surge-vitamin-c",
//     name: "Citrus Surge Vitamin C",
//     price: "449",
//     concern: "Brightening & Dark Spots",
//     images: ["/Amez/c1.jpg", "/Amez/c2.jpg", "/Amez/c3.jpg", "/Amez/c4.jpg", "/Amez/c5.jpg", "/Amez/c6.jpg", "/Amez/c7.jpg"],
//   },
//   {
//     slug: "wedding-glow-therapy",
//     name: "Wedding Glow Therapy",
//     price: "699",
//     concern: "Instant Bridal Radiance",
//     images: ["/Amez/w1.jpg", "/Amez/w2.jpg", "/Amez/w3.jpg", "/Amez/w4.jpg", "/Amez/w5.jpg", "/Amez/w6.jpg", "/Amez/w7.jpg"],
//   },
//   {
//     slug: "ceramide-essential-repair",
//     name: "Ceramide Essential Skin Repair",
//     price: "599",
//     concern: "Barrier Repair & Sensitive Skin",
//     images: ["/Amez/c1.jpg", "/Amez/c2.jpg", "/Amez/c3.jpg", "/Amez/c4.jpg", "/Amez/c5.jpg", "/Amez/c6.jpg", "/Amez/c7.jpg"],
//   },
//   {
//     slug: "bubble-pop-facial-kit",
//     name: "Bubble Pop Facial Kit",
//     price: "499",
//     concern: "Deep Pore Cleansing",
//     images: ["/Amez/b1.jpg", "/Amez/b2.jpg", "/Amez/b3.jpg", "/Amez/b4.jpg", "/Amez/b5.jpg", "/Amez/b6.jpg", "/Amez/b7.jpg"],
//   },
// ];