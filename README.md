# Config-Driven App Generator

A production-ready monorepo for generating applications from configuration files. Built with modern TypeScript, Next.js, Express, and PostgreSQL.

## 🏗️ Architecture

This monorepo follows a clean, scalable architecture:

```
config-driven-app-generator/
├── apps/
│   ├── frontend/          # Next.js frontend application
│   └── backend/           # Express.js API server
├── packages/
│   └── shared/            # Shared types and utilities
└── tools/                 # Build and development tools
```

## 🚀 Tech Stack

### Frontend
- **Next.js 14** with App Router
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **ESLint** & **Prettier** for code quality

### Backend
- **Node.js** with **Express.js**
- **TypeScript** for type safety
- **Prisma ORM** with PostgreSQL
- **Winston** for logging
- **Helmet** & **CORS** for security

### Shared
- **Zod** for runtime validation
- **TypeScript** for shared types

## 📋 Prerequisites

- **Node.js** >= 18.0.0
- **pnpm** >= 8.0.0 (recommended package manager)
- **PostgreSQL** >= 13.0

## 🛠️ Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd config-driven-app-generator
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Environment Setup

Copy the environment example files:

```bash
# Root environment
cp .env.example .env

# Backend environment
cp apps/backend/.env.example apps/backend/.env

# Frontend environment
cp apps/frontend/.env.local.example apps/frontend/.env.local
```

### 4. Database Setup

#### PostgreSQL Installation

Make sure you have PostgreSQL installed and running locally.

#### Database Configuration

Update the `DATABASE_URL` in your `.env` files:

```env
DATABASE_URL=postgresql://username:password@localhost:5432/config_app_generator
```

#### Database Migration

```bash
cd apps/backend
pnpm db:generate  # Generate Prisma client
pnpm db:push      # Push schema to database
pnpm db:seed      # Seed database with sample data
```

## 🏃‍♂️ Development

### Start All Services

```bash
# From root directory
pnpm dev
```

This will start:
- Frontend: http://localhost:3000
- Backend: http://localhost:3001

### Individual Services

```bash
# Frontend only
cd apps/frontend
pnpm dev

# Backend only
cd apps/backend
pnpm dev
```

### Database Management

```bash
cd apps/backend

# Generate Prisma client
pnpm db:generate

# Push schema changes
pnpm db:push

# Run migrations
pnpm db:migrate

# Open Prisma Studio
pnpm db:studio

# Seed database
pnpm db:seed
```

## 📦 Build & Deployment

### Build All Applications

```bash
pnpm build
```

### Production Start

```bash
pnpm start
```

## 🔧 Configuration

The application uses JSON configuration files to define app structure. Here's a sample configuration:

```json
{
  "app": {
    "name": "My App",
    "version": "1.0.0",
    "description": "A sample application"
  },
  "components": [
    {
      "id": "home-page",
      "type": "page",
      "name": "HomePage",
      "path": "/",
      "props": {
        "title": "Welcome"
      }
    }
  ],
  "routes": [
    {
      "path": "/",
      "component": "home-page",
      "method": "GET"
    }
  ],
  "database": {
    "type": "postgresql",
    "connection": {
      "host": "localhost",
      "port": 5432,
      "database": "my_app",
      "username": "user",
      "password": "password"
    }
  }
}
```

## 🔌 API Endpoints

### Configuration API

- `GET /api/config/sample` - Get sample configuration
- `POST /api/config/validate` - Validate configuration
- `POST /api/config/load` - Load configuration from object
- `POST /api/config/load-file` - Load configuration from file
- `GET /api/config/schema` - Get configuration schema

### Health Check

- `GET /health` - Application health status

## 🧪 Testing

```bash
# Run linting
pnpm lint

# Format code
pnpm format

# Check formatting
pnpm format:check
```

## 📁 Project Structure

### Frontend (`apps/frontend/`)
```
src/
├── app/                 # Next.js App Router pages
├── components/          # Reusable components
├── lib/                 # Utility functions
└── types/               # TypeScript types
```

### Backend (`apps/backend/`)
```
src/
├── middleware/          # Express middleware
├── routes/              # API routes
├── services/            # Business logic
├── lib/                 # Utilities (logger, database)
└── types/               # TypeScript types
```

### Shared (`packages/shared/`)
```
src/
├── types/               # Shared TypeScript types
├── config/              # Configuration utilities
└── index.ts             # Package exports
```

## 🎯 Features

- ✅ **Type-safe configuration** with Zod validation
- ✅ **Hot reload** in development
- ✅ **Database migrations** with Prisma
- ✅ **Structured logging** with Winston
- ✅ **Error handling** middleware
- ✅ **CORS & Security** headers
- ✅ **Environment variables** management
- ✅ **Code formatting** with Prettier
- ✅ **Linting** with ESLint
- ✅ **Monorepo** structure with shared packages

## 🚨 Environment Variables

### Required Variables

```env
# Backend
DATABASE_URL=postgresql://username:password@localhost:5432/config_app_generator
PORT=3001

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### Optional Variables

```env
# Logging
LOG_LEVEL=info
LOG_FILE=logs/app.log

# Security
JWT_SECRET=your-secret-key
CORS_ORIGIN=http://localhost:3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=config_app_generator
DB_USER=username
DB_PASSWORD=password
```

## 🔄 Development Workflow

1. **Create feature branch**
2. **Make changes**
3. **Run tests**: `pnpm lint`
4. **Format code**: `pnpm format`
5. **Commit changes**
6. **Push and create PR**

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Errors**
   - Ensure PostgreSQL is running
   - Check `DATABASE_URL` configuration
   - Verify database exists

2. **Module Resolution Errors**
   - Run `pnpm install` from root
   - Clear node_modules and reinstall

3. **Port Conflicts**
   - Change ports in `.env` files
   - Kill processes using ports

4. **Prisma Client Issues**
   - Run `pnpm db:generate`
   - Check Prisma schema syntax

### Getting Help

- Check the logs in the console
- Review environment variables
- Verify database connection
- Check network connectivity

## 📄 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 🔮 Future Enhancements

- [ ] Authentication & Authorization
- [ ] File upload handling
- [ ] Real-time updates with WebSockets
- [ ] Docker containerization
- [ ] CI/CD pipeline
- [ ] Monitoring & analytics
- [ ] Multi-tenant support
- [ ] Plugin system
