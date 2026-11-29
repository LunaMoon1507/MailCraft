import { prisma } from './src/prisma.js';

async function main() {
    const achievements = await prisma.achievement.findMany();

    const unlocked = await prisma.userAchievement.findMany();

    console.log('Achievement definitions:', achievements.length);
    console.log('Unlocked achievements:', unlocked.length);
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });