-- CreateTable
CREATE TABLE "AnimeCache" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "malId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "titleEn" TEXT,
    "titleJa" TEXT,
    "synonymsJson" TEXT,
    "synopsis" TEXT,
    "mediaType" TEXT,
    "airingStatus" TEXT,
    "totalEpisodes" INTEGER,
    "averageEpisodeDuration" INTEGER,
    "meanScore" REAL,
    "rank" INTEGER,
    "popularity" INTEGER,
    "startDate" TEXT,
    "endDate" TEXT,
    "seasonYear" INTEGER,
    "seasonName" TEXT,
    "posterUrl" TEXT,
    "posterLargeUrl" TEXT,
    "cachedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Genre" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Studio" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "WatchEntry" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "animeId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'plan_to_watch',
    "watchedEpisodes" INTEGER NOT NULL DEFAULT 0,
    "score" INTEGER,
    "isFavorite" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "startedAt" DATETIME,
    "finishedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WatchEntry_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES "AnimeCache" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Achievement" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "targetValue" INTEGER NOT NULL,
    "currentValue" INTEGER NOT NULL DEFAULT 0,
    "unlockedAt" DATETIME
);

-- CreateTable
CREATE TABLE "CatalogSnapshot" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "malIdsJson" TEXT NOT NULL,
    "cachedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "_AnimeCacheToGenre" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,
    CONSTRAINT "_AnimeCacheToGenre_A_fkey" FOREIGN KEY ("A") REFERENCES "AnimeCache" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_AnimeCacheToGenre_B_fkey" FOREIGN KEY ("B") REFERENCES "Genre" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "_AnimeCacheToStudio" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,
    CONSTRAINT "_AnimeCacheToStudio_A_fkey" FOREIGN KEY ("A") REFERENCES "AnimeCache" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_AnimeCacheToStudio_B_fkey" FOREIGN KEY ("B") REFERENCES "Studio" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "_AchievementToWatchEntry" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,
    CONSTRAINT "_AchievementToWatchEntry_A_fkey" FOREIGN KEY ("A") REFERENCES "Achievement" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_AchievementToWatchEntry_B_fkey" FOREIGN KEY ("B") REFERENCES "WatchEntry" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "AnimeCache_malId_key" ON "AnimeCache"("malId");

-- CreateIndex
CREATE UNIQUE INDEX "WatchEntry_animeId_key" ON "WatchEntry"("animeId");

-- CreateIndex
CREATE UNIQUE INDEX "Achievement_code_key" ON "Achievement"("code");

-- CreateIndex
CREATE UNIQUE INDEX "_AnimeCacheToGenre_AB_unique" ON "_AnimeCacheToGenre"("A", "B");

-- CreateIndex
CREATE INDEX "_AnimeCacheToGenre_B_index" ON "_AnimeCacheToGenre"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_AnimeCacheToStudio_AB_unique" ON "_AnimeCacheToStudio"("A", "B");

-- CreateIndex
CREATE INDEX "_AnimeCacheToStudio_B_index" ON "_AnimeCacheToStudio"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_AchievementToWatchEntry_AB_unique" ON "_AchievementToWatchEntry"("A", "B");

-- CreateIndex
CREATE INDEX "_AchievementToWatchEntry_B_index" ON "_AchievementToWatchEntry"("B");
