
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkFiles() {
    try {
        console.log('Checking all files in database...');
        const files = await prisma.file.findMany({
            include: {
                project: true,
                owner: true
            }
        });
        console.log(`Found ${files.length} files.`);
        files.forEach(f => {
            console.log(`- File: ${f.name} (ID: ${f.id})`);
            console.log(`  Project: ${f.project?.title} (ID: ${f.projectId})`);
            console.log(`  Owner: ${f.owner?.email} (ID: ${f.ownerId})`);
            console.log(`  Access: ${f.accessRole}, Public: ${f.isPublic}`);
        });

        console.log('\nChecking projects...');
        const projects = await prisma.project.findMany({
            include: {
                assignedFreelancer: true,
                milestones: true
            }
        });
        projects.forEach(p => {
            console.log(`- Project: ${p.title} (ID: ${p.id})`);
            console.log(`  Status: ${p.status}`);
            console.log(`  Assigned Freelancer: ${p.assignedFreelancer?.email} (ID: ${p.assignedFreelancerId})`);
            console.log(`  Attachments (Array):`, p.attachments);
            console.log(`  Milestones:`);
            p.milestones.forEach(m => {
                console.log(`    - ${m.title}: ${m.status} (ID: ${m.id})`);
            });
        });

    } catch (error) {
        console.error('Error checking files:', error);
    } finally {
        await prisma.$disconnect();
    }
}

checkFiles();
