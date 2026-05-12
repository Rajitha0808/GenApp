# Quick Setup Guide

## 🚀 Get Started in 5 Minutes

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Setup Environment
```bash
cp .env.example .env
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.local.example apps/frontend/.env.local
```

### 3. Setup Database
```bash
cd apps/backend
pnpm db:generate
pnpm db:push
pnpm db:seed
```

### 4. Start Development
```bash
cd ../../
pnpm dev
```

Visit:
- Frontend: http://localhost:3000
- Backend: http://localhost:3001

## 📋 What's Included

✅ **Monorepo Structure** - Clean separation of concerns
✅ **TypeScript** - Full type safety across all packages
✅ **Next.js 14** - Modern React framework with App Router
✅ **Express.js** - Robust backend API
✅ **PostgreSQL + Prisma** - Type-safe database operations
✅ **Config Validation** - Zod schemas for runtime validation
✅ **Error Handling** - Comprehensive error middleware
✅ **Logging** - Winston-based structured logging
✅ **Environment Management** - Secure env variable handling
✅ **Code Quality** - ESLint + Prettier configuration
✅ **Hot Reload** - Development-time code refresh
✅ **Database Seeding** - Sample data for testing

## 🎯 Next Steps

1. **Configure your database** in `.env` files
2. **Customize the config schema** in `packages/shared/src/types/config.ts`
3. **Add your own API routes** in `apps/backend/src/routes/`
4. **Build frontend components** in `apps/frontend/src/`
5. **Deploy to production** using the build scripts

## 🔧 Common Commands

```bash
# Development
pnpm dev              # Start all services
pnpm build            # Build for production
pnpm start            # Start production servers

# Backend
cd apps/backend
pnpm db:studio        # Open Prisma Studio
pnpm db:migrate       # Run migrations
pnpm lint             # Check code quality

# Frontend
cd apps/frontend
pnpm build            # Build Next.js app
pnpm lint             # Check code quality

# Code Quality
pnpm format           # Format all code
pnpm format:check     # Check formatting
pnpm clean            # Clean build artifacts
```

## 🐛 Troubleshooting

**Database connection failed?**
- Check PostgreSQL is running
- Verify `DATABASE_URL` in `.env`
- Run `pnpm db:push` to sync schema

**Module not found errors?**
- Run `pnpm install` from root directory
- Clear node_modules and reinstall

**Port conflicts?**
- Change ports in `.env` files
- Kill processes using ports 3000/3001

## 📚 Key Files to Understand

- `packages/shared/src/types/config.ts` - Configuration schemas
- `apps/backend/src/services/configService.ts` - Config loading logic
- `apps/backend/src/routes/config.ts` - API endpoints
- `apps/backend/prisma/schema.prisma` - Database schema
- `apps/frontend/src/app/page.tsx` - Frontend homepage

Happy coding! 🎉
