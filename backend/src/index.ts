import { createApplication } from "@specific-dev/framework";
import * as appSchema from './db/schema/schema.js';
import * as authSchema from './db/schema/auth-schema.js';
import { registerGameRoutes } from './routes/game.js';

const schema = { ...appSchema, ...authSchema };

// Create application with schema for full database type support
export const app = await createApplication(schema);

// Export App type for use in route files
export type App = typeof app;

// Set up authentication with email/password and OAuth providers
app.withAuth();

// Register game routes
registerGameRoutes(app);

await app.run();
app.logger.info('Application running');
