import { PrismaClient } from '@prisma/client';
import { configService } from '../src/services/configService';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create sample configuration
  const sampleConfig = configService.generateSampleConfig();

  // Create a sample config entry
  const config = await prisma.config.create({
    data: {
      name: 'Sample Web App',
      description: 'A sample web application configuration',
      config: sampleConfig as any, // Prisma Json type
      version: '1.0.0',
      isActive: true,
    },
  });

  console.log('✅ Created sample config:', config.name);

  // Create a sample project
  const project = await prisma.project.create({
    data: {
      name: 'Sample Project',
      description: 'A sample project using the sample configuration',
      configId: config.id,
      status: 'active',
      settings: {
        theme: 'light',
        language: 'en',
      },
    },
  });

  console.log('✅ Created sample project:', project.name);

  // Create a sample generation log
  const generationLog = await prisma.generationLog.create({
    data: {
      projectId: project.id,
      configId: config.id,
      status: 'completed',
      outputPath: '/generated/sample-project',
      metadata: {
        generatedAt: new Date().toISOString(),
        filesGenerated: 12,
        buildTime: '2.5s',
      },
    },
  });

  console.log('✅ Created sample generation log');

  console.log('🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
