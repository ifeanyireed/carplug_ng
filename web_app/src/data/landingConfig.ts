export interface LandingBrandItem {
  id: string;
  name: string;
  logo: string;
  width: number;
  height: number;
  customClass?: string;
}

export interface LandingBodyTypeItem {
  id: string;
  number: string;
  name: string;
  units: number;
  image: string;
  imageAlt: string;
  imageClass?: string;
}

export interface LandingBestSellingMake {
  id: string;
  name: string;
  startingPrice: string;
  image: string;
  imageAlt: string;
  logo: string;
  logoAlt: string;
  logoClass?: string;
  gridSpan: "top" | "bottom";
}

export interface LandingCustomerStory {
  id: string;
  name: string;
  vehicle: string;
  videoSrc: string;
  initialProgress?: number;
}

export interface LandingSocialLinks {
  facebook: string;
  instagram: string;
  x: string;
  tiktok: string;
}

export interface LandingContactInfo {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  hours: string;
}

export interface LandingConfig {
  heroImage: string;
  brands: LandingBrandItem[];
  bodyTypes: LandingBodyTypeItem[];
  bestSellingMakes: LandingBestSellingMake[];
  stories: LandingCustomerStory[];
  socialLinks: LandingSocialLinks;
  contactInfo: LandingContactInfo;
}

export const DEFAULT_LANDING_CONFIG: LandingConfig = {
  heroImage:
    "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679177/carplug/cars/car1.jpg",
  brands: [
    {
      id: "ford",
      name: "Ford",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679194/carplug/brands/ford.svg",
      width: 110,
      height: 44,
    },
    {
      id: "infiniti",
      name: "Infiniti",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679195/carplug/brands/infiniti.png",
      width: 90,
      height: 55,
    },
    {
      id: "lexus",
      name: "Lexus",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679196/carplug/brands/lexus.png",
      width: 130,
      height: 52,
    },
    {
      id: "mitsubishi",
      name: "Mitsubishi Motors",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679198/carplug/brands/mitsubishi.png",
      width: 95,
      height: 58,
    },
    {
      id: "toyota",
      name: "Toyota",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679199/carplug/brands/toyota.png",
      width: 130,
      height: 48,
    },
    {
      id: "mercedes",
      name: "Mercedes-Benz",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679197/carplug/brands/mercedes.png",
      width: 160,
      height: 60,
      customClass: "scale-115 sm:scale-125 max-h-14 sm:max-h-16",
    },
    {
      id: "bmw",
      name: "BMW",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679191/carplug/brands/bmw.svg",
      width: 58,
      height: 58,
    },
  ],
  bodyTypes: [
    {
      id: "suv",
      number: "01",
      name: "SUV",
      units: 1270,
      image: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679180/carplug/cars/car5.jpg",
      imageAlt: "White Luxury SUV",
      imageClass:
        "object-contain object-center scale-[2.5] translate-x-[46%] group-hover:scale-[2.56] transition-transform duration-500",
    },
    {
      id: "coupe",
      number: "02",
      name: "Coupe",
      units: 1435,
      image: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679179/carplug/cars/car4.jpg",
      imageAlt: "Dark Sports Coupe",
      imageClass:
        "object-contain object-center scale-[2.7] translate-x-[52%] group-hover:scale-[2.76] transition-transform duration-500",
    },
    {
      id: "sedan",
      number: "03",
      name: "Sedan",
      units: 2455,
      image: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679181/carplug/cars/car7.jpg",
      imageAlt: "Silver Luxury Sedan",
      imageClass:
        "object-contain object-center scale-[2.45] translate-x-[44%] group-hover:scale-[2.52] transition-transform duration-500",
    },
    {
      id: "jeep",
      number: "04",
      name: "Jeep",
      units: 955,
      image: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679178/carplug/cars/car3.jpg",
      imageAlt: "Classic White Jeep 4x4",
      imageClass:
        "object-contain object-center scale-[2.6] translate-x-[46%] group-hover:scale-[2.66] transition-transform duration-500",
    },
    {
      id: "hatchback",
      number: "05",
      name: "Hatchback",
      units: 955,
      image: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679178/carplug/cars/car2.jpg",
      imageAlt: "White Compact Hatchback",
      imageClass:
        "object-contain object-center scale-[2.5] translate-x-[46%] group-hover:scale-[2.56] transition-transform duration-500",
    },
  ],
  bestSellingMakes: [
    {
      id: "bmw",
      name: "BMW",
      startingPrice: "from $50K",
      image: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679190/carplug/cars/car19.jpg",
      imageAlt: "White BMW M6 Coupe",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679191/carplug/brands/bmw.svg",
      logoAlt: "BMW Logo",
      gridSpan: "top",
    },
    {
      id: "toyota",
      name: "Toyota",
      startingPrice: "from $50K",
      image: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679191/carplug/cars/car20.jpg",
      imageAlt: "White Toyota C-HR",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679199/carplug/brands/toyota.png",
      logoAlt: "Toyota Logo",
      gridSpan: "top",
    },
    {
      id: "mercedes",
      name: "Mercedes - Benz",
      startingPrice: "from $40K",
      image: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679184/carplug/cars/car12.jpg",
      imageAlt: "White Mercedes-Benz C-Class",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679197/carplug/brands/mercedes.png",
      logoAlt: "Mercedes-Benz Logo",
      gridSpan: "bottom",
    },
    {
      id: "lexus",
      name: "Lexus",
      startingPrice: "from $50K",
      image: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679183/carplug/cars/car11.jpg",
      imageAlt: "Lexus Showcase",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679196/carplug/brands/lexus.png",
      logoAlt: "Lexus Logo",
      gridSpan: "bottom",
    },
    {
      id: "ford",
      name: "Ford",
      startingPrice: "from $60K",
      image: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679182/carplug/cars/car10.jpg",
      imageAlt: "Grey Ford Ranger Pickup",
      logo: "https://res.cloudinary.com/cgiq8vwf/image/upload/v1789679194/carplug/brands/ford.svg",
      logoAlt: "Ford Logo",
      gridSpan: "bottom",
    },
  ],
  stories: [
    {
      id: "story-1",
      name: "Portgass D. Ace",
      vehicle: "2019 Honda HR-V SE 1.5 Auto",
      videoSrc:
        "https://res.cloudinary.com/cgiq8vwf/video/upload/v1789679218/carplug/stories/story1.mp4",
      initialProgress: 25,
    },
    {
      id: "story-2",
      name: "Figarland Shanks",
      vehicle: "2019 Daihatsu TERIOS X DLX 1.5 Manual",
      videoSrc:
        "https://res.cloudinary.com/cgiq8vwf/video/upload/v1789679232/carplug/stories/story2.mp4",
      initialProgress: 5,
    },
    {
      id: "story-3",
      name: "Gol D. Roger",
      vehicle: "2018 Honda CR-V TURBO PRESTIGE 1.5 Auto",
      videoSrc:
        "https://res.cloudinary.com/cgiq8vwf/video/upload/v1789679251/carplug/stories/story3.mp4",
      initialProgress: 5,
    },
  ],
  socialLinks: {
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
    x: "https://x.com",
    tiktok: "https://tiktok.com",
  },
  contactInfo: {
    phone: "+234 803 500 4401",
    whatsapp: "+234 803 500 4401",
    email: "support@mycars.ng",
    address: "Plot 14 Admiralty Way, Lekki Phase 1, Lagos",
    hours: "Mon - Sat: 8:00 AM - 6:00 PM WAT",
  },
};

export function mergeLandingConfig(
  raw?: Partial<LandingConfig> | null
): LandingConfig {
  if (!raw || typeof raw !== "object") {
    return DEFAULT_LANDING_CONFIG;
  }

  return {
    heroImage:
      typeof raw.heroImage === "string" && raw.heroImage.trim()
        ? raw.heroImage.trim()
        : DEFAULT_LANDING_CONFIG.heroImage,
    brands:
      Array.isArray(raw.brands) && raw.brands.length > 0
        ? raw.brands
        : DEFAULT_LANDING_CONFIG.brands,
    bodyTypes:
      Array.isArray(raw.bodyTypes) && raw.bodyTypes.length > 0
        ? raw.bodyTypes
        : DEFAULT_LANDING_CONFIG.bodyTypes,
    bestSellingMakes:
      Array.isArray(raw.bestSellingMakes) && raw.bestSellingMakes.length > 0
        ? raw.bestSellingMakes
        : DEFAULT_LANDING_CONFIG.bestSellingMakes,
    stories:
      Array.isArray(raw.stories) && raw.stories.length > 0
        ? raw.stories
        : DEFAULT_LANDING_CONFIG.stories,
    socialLinks: {
      ...DEFAULT_LANDING_CONFIG.socialLinks,
      ...(raw.socialLinks || {}),
    },
    contactInfo: {
      ...DEFAULT_LANDING_CONFIG.contactInfo,
      ...(raw.contactInfo || {}),
    },
  };
}
