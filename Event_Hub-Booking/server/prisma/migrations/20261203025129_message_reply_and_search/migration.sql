-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "searchText" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "replyFromId" TEXT;
