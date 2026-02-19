-- CreateTable
CREATE TABLE "post" (
    "id" UUID NOT NULL,
    "title" VARCHAR(256) NOT NULL,
    "content" VARCHAR(256) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3),

    CONSTRAINT "post_pkey" PRIMARY KEY ("id")
);
