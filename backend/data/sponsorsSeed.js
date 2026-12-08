import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  isCloudinaryConfigured,
  uploadSponsorLogoFile,
} from "../config/cloudinary.js";
import Sponsor from "../models/Sponsor.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SPONSORS_ASSETS_DIR = path.resolve(
  __dirname,
  "../../frontend/public/assets/sponsors"
);

export const TECHITHON_SPONSORS = [
  {
    slug: "tcs",
    companyName: "TCS",
    partnerType: "TITLE ENTERPRISE PARTNER",
    localAssetFile: "tcs.png",
    accent: "primary",
    displayOrder: 1,
  },
  {
    slug: "infosys",
    companyName: "Infosys",
    partnerType: "DIGITAL INNOVATION PARTNER",
    localAssetFile: "infosys.png",
    accent: "tertiary",
    displayOrder: 2,
  },
  {
    slug: "hcl",
    companyName: "HCLTech",
    partnerType: "ENGINEERING TRACK PARTNER",
    localAssetFile: "hcl.png",
    accent: "primary",
    displayOrder: 3,
  },
  {
    slug: "wipro",
    companyName: "Wipro",
    partnerType: "CLOUD & AI PARTNER",
    localAssetFile: "wipro.png",
    accent: "secondary",
    displayOrder: 4,
  },
  {
    slug: "accenture",
    companyName: "Accenture",
    partnerType: "TECH CONSULTING PARTNER",
    localAssetFile: "accenture.png",
    accent: "secondary",
    displayOrder: 5,
  },
  {
    slug: "ibm",
    companyName: "IBM",
    partnerType: "QUANTUM & AI PARTNER",
    localAssetFile: "ibm.png",
    accent: "tertiary",
    displayOrder: 6,
  },
  {
    slug: "capgemini",
    companyName: "Capgemini",
    partnerType: "SOFTWARE SPRINT PARTNER",
    localAssetFile: "capgemini.png",
    accent: "primary",
    displayOrder: 7,
  },
  {
    slug: "cognizant",
    companyName: "Cognizant",
    partnerType: "PLATFORM ENGINEERING",
    localAssetFile: "cognizant.png",
    accent: "tertiary",
    displayOrder: 8,
  },
  {
    slug: "tech-mahindra",
    companyName: "Tech Mahindra",
    partnerType: "CONNECTIVITY & IOT PARTNER",
    localAssetFile: "tech_mahindra.png",
    accent: "secondary",
    displayOrder: 9,
  },
  {
    slug: "deloitte",
    companyName: "Deloitte",
    partnerType: "STRATEGY & CYBER PARTNER",
    localAssetFile: "deloitte.png",
    accent: "primary",
    displayOrder: 10,
  },
];

async function uploadAndBuildSponsorDoc(item) {
  const logoPath = path.join(SPONSORS_ASSETS_DIR, item.localAssetFile);
  const { imageUrl, imagePublicId } = await uploadSponsorLogoFile(
    logoPath,
    item.slug
  );

  return {
    slug: item.slug,
    companyName: item.companyName,
    partnerType: item.partnerType,
    imageUrl,
    imagePublicId,
    accent: item.accent,
    displayOrder: item.displayOrder,
    isActive: true,
  };
}

export const seedSponsorsIfEmpty = async () => {
  const existingCount = await Sponsor.countDocuments();
  if (existingCount > 0) {
    return 0;
  }

  if (!isCloudinaryConfigured()) {
    console.warn(
      "Skipped automatic sponsor seeding: Cloudinary credentials are not set in backend/.env. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET, then run npm run seed:sponsors."
    );
    return 0;
  }

  const docs = [];
  for (const item of TECHITHON_SPONSORS) {
    docs.push(await uploadAndBuildSponsorDoc(item));
  }

  const inserted = await Sponsor.insertMany(docs, { ordered: true });
  console.log(
    `Uploaded ${inserted.length} sponsor logos to Cloudinary and seeded MongoDB sponsors collection`
  );
  return inserted.length;
};

export const upsertDefaultSponsors = async () => {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Cloudinary credentials missing in backend/.env (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)."
    );
  }

  let processed = 0;
  for (const item of TECHITHON_SPONSORS) {
    const doc = await uploadAndBuildSponsorDoc(item);
    await Sponsor.findOneAndUpdate(
      { $or: [{ slug: doc.slug }, { companyName: doc.companyName }] },
      { $set: doc },
      { upsert: true, new: true, runValidators: true }
    );
    processed += 1;
  }
  return processed;
};
