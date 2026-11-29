# Baymax Personal Assistant

Baymax is a Next.js web application functioning as a personal assistant, featuring an AI persona, Google OAuth for Gmail and Calendar integration, and access to a local Obsidian vault.

## Getting Started

Follow these steps to set up and run the project locally.

### 1. Prerequisites

- **Node.js**: Ensure you have Node.js installed (v18 or higher recommended).
- **npm**: (or yarn/pnpm/bun) to manage dependencies.

### 2. Installation

Navigate to the project bundle and install the required dependencies:

```bash
cd baymax
npm install
```

### 3. Environment Variables

Create or update the `.env.local` file in the root of the `baymax` directory with the following keys. A template might already be present:

```env
# Gemini API Key for the AI persona
GEMINI_API_KEY=your_gemini_api_key

# Google OAuth (for Gmail & Calendar integrations)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# NextAuth configuration
NEXTAUTH_SECRET=your_nextauth_secret_here
NEXTAUTH_URL=http://localhost:3000

# Obsidian Vault Path (absolute path to your vault)
OBSIDIAN_VAULT_PATH=C:/Users/your-user/Documents/Your-Vault
```

_Note: Make sure your `NEXTAUTH_URL` matches your local development URL. If you are using Windows, ensure your `OBSIDIAN_VAULT_PATH` uses forward slashes `/` or escaped backslashes `\\` as needed._

### 4. Running the Development Server

Start the Next.js development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result. The application will automatically reload if you change any of the source files.

### 5. Building for Production

To build the application for a production environment, run:

```bash
npm run build
```

Once the build is complete, you can start the production server:

```bash
npm start
```

## Features Overview

- **AI Persona**: Integrated with the latest Google GenAI SDK.
- **Productivity**: Connects securely to Google Gmail and Calendar.
- **Note Access**: Direct reading from your local Obsidian workspace. 
