import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { STARTER_SEED_DATA } from "./seed-data";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is required to run seed.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

async function main() {
  const verifiedAt = new Date("2026-12-01T00:00:00.000Z");

  // 1. Seed States
  for (const state of STARTER_SEED_DATA.states) {
    await prisma.state.upsert({
      where: { code: state.code },
      create: {
        code: state.code,
        name: state.name,
        authorityName: state.authorityName,
        legalDrinkingAge: state.legalDrinkingAge,
      },
      update: {
        name: state.name,
        authorityName: state.authorityName,
        legalDrinkingAge: state.legalDrinkingAge,
      },
    });
  }

  // 2. Seed Users
  const userIdByEmail = new Map<string, string>();
  for (const user of STARTER_SEED_DATA.users) {
    const passwordHash = await bcrypt.hash(user.password, 10);
    const upserted = await prisma.user.upsert({
      where: { email: user.email },
      create: {
        name: user.name,
        email: user.email,
        passwordHash,
        handle: user.handle,
        bio: user.bio,
        role: user.role,
        dateOfBirth: new Date(`${user.dateOfBirth}T00:00:00.000Z`),
        homeStateCode: user.homeStateCode,
        ageVerifiedAt: verifiedAt,
      },
      update: {
        name: user.name,
        handle: user.handle,
        bio: user.bio,
        role: user.role,
        dateOfBirth: new Date(`${user.dateOfBirth}T00:00:00.000Z`),
        homeStateCode: user.homeStateCode,
        ageVerifiedAt: verifiedAt,
      },
    });
    userIdByEmail.set(user.email, upserted.id);
  }

  // 3. Seed Master Bottles
  const bottleIdBySlug = new Map<string, string>();
  for (const bottle of STARTER_SEED_DATA.bottles) {
    const upserted = await prisma.bottle.upsert({
      where: { slug: bottle.slug },
      create: {
        slug: bottle.slug,
        name: bottle.name,
        normalizedName: bottle.normalizedName,
        category: bottle.category,
        subCategory: bottle.subCategory,
        description: bottle.description,
        curatedTastingNotes: bottle.curatedTastingNotes,
        curatedOccasions: bottle.curatedOccasions,
      },
      update: {
        name: bottle.name,
        normalizedName: bottle.normalizedName,
        category: bottle.category,
        subCategory: bottle.subCategory,
        description: bottle.description,
        curatedTastingNotes: bottle.curatedTastingNotes,
        curatedOccasions: bottle.curatedOccasions,
      },
    });
    bottleIdBySlug.set(bottle.slug, upserted.id);
  }

  // 4. Seed StateListings
  for (const listing of STARTER_SEED_DATA.listings) {
    const bottleId = bottleIdBySlug.get(listing.bottleSlug);
    if (!bottleId) {
      throw new Error(`Missing bottle for listing slug: ${listing.bottleSlug}`);
    }
    const priceListDate = new Date(`${listing.priceListDate}T00:00:00.000Z`);

    await prisma.stateListing.upsert({
      where: {
        stateCode_productCode: {
          stateCode: listing.stateCode,
          productCode: listing.productCode,
        },
      },
      create: {
        bottleId,
        stateCode: listing.stateCode,
        listType: listing.listType,
        productCode: listing.productCode,
        rawDescription: listing.rawDescription,
        sizeMl: listing.sizeMl,
        strengthProof: listing.strengthProof,
        mrp: listing.mrp,
        previousMrp: listing.previousMrp,
        isActive: listing.isActive,
        priceListDate,
      },
      update: {
        bottleId,
        listType: listing.listType,
        rawDescription: listing.rawDescription,
        sizeMl: listing.sizeMl,
        strengthProof: listing.strengthProof,
        mrp: listing.mrp,
        previousMrp: listing.previousMrp,
        isActive: listing.isActive,
        priceListDate,
      },
    });
  }

  // 5. Seed Reviews (Curators & Members only; never Admin)
  for (const review of STARTER_SEED_DATA.reviews) {
    const bottleId = bottleIdBySlug.get(review.bottleSlug);
    const userId = userIdByEmail.get(review.userEmail);
    if (!bottleId || !userId) {
      throw new Error(
        `Missing bottle/user for review: ${review.bottleSlug} / ${review.userEmail}`
      );
    }

    await prisma.review.upsert({
      where: {
        bottleId_userId: {
          bottleId,
          userId,
        },
      },
      create: {
        bottleId,
        userId,
        rating: review.rating,
        body: review.body,
        tastingNotes: review.tastingNotes,
        moodTags: review.moodTags,
        companyTags: review.companyTags,
        timeTags: review.timeTags,
      },
      update: {
        rating: review.rating,
        body: review.body,
        tastingNotes: review.tastingNotes,
        moodTags: review.moodTags,
        companyTags: review.companyTags,
        timeTags: review.timeTags,
      },
    });
  }

  // 6. Recompute Bottle aggregate fields from actual Reviews
  for (const [, bottleId] of bottleIdBySlug) {
    const reviews = await prisma.review.findMany({
      where: { bottleId },
      include: { user: { select: { role: true } } },
    });

    const reviewCount = reviews.length;
    const curatorReviewCount = reviews.filter(
      (r) => r.user.role === "CURATOR"
    ).length;
    const avgRating =
      reviewCount > 0
        ? Number(
            (
              reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
            ).toFixed(2)
          )
        : null;

    await prisma.bottle.update({
      where: { id: bottleId },
      data: {
        avgRating,
        reviewCount,
        curatorReviewCount,
        communityTastingNotes: uniqueSorted(
          reviews.flatMap((r) => r.tastingNotes)
        ),
        communityMoodTags: uniqueSorted(reviews.flatMap((r) => r.moodTags)),
        communityCompanyTags: uniqueSorted(
          reviews.flatMap((r) => r.companyTags)
        ),
        communityTimeTags: uniqueSorted(reviews.flatMap((r) => r.timeTags)),
      },
    });
  }

  // 7. Seed Recipes
  const recipeIdBySlug = new Map<string, string>();
  for (const recipe of STARTER_SEED_DATA.recipes) {
    const authorId = userIdByEmail.get(recipe.authorEmail);
    if (!authorId) {
      throw new Error(`Missing author for recipe: ${recipe.authorEmail}`);
    }
    const bottleId = recipe.bottleSlug
      ? (bottleIdBySlug.get(recipe.bottleSlug) ?? null)
      : null;
    if (recipe.bottleSlug && !bottleId) {
      throw new Error(`Missing bottle for recipe: ${recipe.bottleSlug}`);
    }

    const upserted = await prisma.recipe.upsert({
      where: { slug: recipe.slug },
      create: {
        title: recipe.title,
        slug: recipe.slug,
        drinkType: recipe.drinkType,
        tier: recipe.tier,
        bottleId,
        authorId,
        summary: recipe.summary,
        ingredients: recipe.ingredients,
        steps: recipe.steps,
        homeMixers: recipe.homeMixers,
        prepMinutes: recipe.prepMinutes,
      },
      update: {
        title: recipe.title,
        drinkType: recipe.drinkType,
        tier: recipe.tier,
        bottleId,
        authorId,
        summary: recipe.summary,
        ingredients: recipe.ingredients,
        steps: recipe.steps,
        homeMixers: recipe.homeMixers,
        prepMinutes: recipe.prepMinutes,
      },
    });
    recipeIdBySlug.set(recipe.slug, upserted.id);
  }

  // 8. Seed RecipeLikes & sync Recipe.likeCount
  for (const like of STARTER_SEED_DATA.recipeLikes) {
    const userId = userIdByEmail.get(like.userEmail);
    const recipeId = recipeIdBySlug.get(like.recipeSlug);
    if (!userId || !recipeId) {
      throw new Error(
        `Missing user/recipe for like: ${like.userEmail} / ${like.recipeSlug}`
      );
    }

    await prisma.recipeLike.upsert({
      where: {
        userId_recipeId: { userId, recipeId },
      },
      create: { userId, recipeId },
      update: {},
    });
  }

  for (const [, recipeId] of recipeIdBySlug) {
    const likeCount = await prisma.recipeLike.count({
      where: { recipeId },
    });
    await prisma.recipe.update({
      where: { id: recipeId },
      data: { likeCount },
    });
  }

  // 9. Seed FavoriteBottles
  for (const fav of STARTER_SEED_DATA.favoriteBottles) {
    const userId = userIdByEmail.get(fav.userEmail);
    const bottleId = bottleIdBySlug.get(fav.bottleSlug);
    if (!userId || !bottleId) {
      throw new Error(
        `Missing user/bottle for favorite: ${fav.userEmail} / ${fav.bottleSlug}`
      );
    }

    await prisma.favoriteBottle.upsert({
      where: {
        userId_bottleId: { userId, bottleId },
      },
      create: { userId, bottleId },
      update: {},
    });
  }

  console.log(
    `Seeded ${STARTER_SEED_DATA.states.length} state(s), ${STARTER_SEED_DATA.users.length} users, ${STARTER_SEED_DATA.bottles.length} bottles, ${STARTER_SEED_DATA.listings.length} listings, ${STARTER_SEED_DATA.reviews.length} reviews, and ${STARTER_SEED_DATA.recipes.length} recipes.`
  );
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
