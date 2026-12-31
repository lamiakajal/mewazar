import mongoose from "mongoose";
import ImageAsset from "@/models/ImageAsset";
import ProductModel from "@/models/Product";
import ReviewModel from "@/models/Review";
import User from "@/models/User";
import SettingsModel from "@/models/Settings";
import { destroyOwnImage, isOwnCloudinaryUrl } from "@/lib/cloudinary";

const UPLOAD = /^\/api\/images\/([a-f0-9]{24})$/;

/** True when a product, review, customer or the shop settings still point at this photo. */
async function stillReferenced(url: string): Promise<boolean> {
  const [product, review, user, settings] = await Promise.all([
    ProductModel.exists({ images: url }),
    ReviewModel.exists({ images: url }),
    User.exists({ image: url }),
    SettingsModel.exists({ $or: [{ "data.brand.logoUrl": url }, { "data.categories.image": url }] }).catch(() => null),
  ]);
  return !!(product || review || user || settings);
}

/**
 * Removes uploaded photos once nothing uses them any more: from the database, or from Cloudinary.
 * Call it AFTER the record that held the photo has been saved or deleted, so the "still used?" check is accurate.
 */
export async function deleteUnusedUploads(before: string[], after: string[]): Promise<void> {
  const keep = new Set(after);
  const removed = before.filter((url) => url && !keep.has(url));

  const ids = removed
    .map((url) => UPLOAD.exec(url)?.[1])
    .filter((id): id is string => !!id && mongoose.isValidObjectId(id));
  if (ids.length) await ImageAsset.deleteMany({ _id: { $in: ids } });

  for (const url of removed) {
    if (!isOwnCloudinaryUrl(url)) continue;
    if (!(await stillReferenced(url))) await destroyOwnImage(url);
  }
}
