# Socialgram

A full-stack social network inspired by Instagram: posts, reels, stories, real-time chat and notifications.

**Stack:** React 18, Vite, Redux Toolkit, Tailwind CSS · Node.js, Express, MongoDB, Socket.IO

![Home feed](docs/screenshots/feed.jpg)

## Features

- **Feed and posts:** photo and video posts, likes, threaded comments, saves, tagging, sharing
- **Reels:** vertical video feed with autoplay and double-tap to like
- **Stories:** 24-hour stories with likes and replies
- **Chat:** real-time messages, media, typing indicator, read receipts, online status, unsend
- **Social:** public and private accounts, follow requests, search, live notifications
- **Account:** profile editing, preset avatars, password reset by email, account deletion

## Screenshots

| Messages | Reels |
| :---: | :---: |
| ![Direct messages](docs/screenshots/messages.jpg) | ![Reels](docs/screenshots/reels.jpg) |
| **Profile** | **Post** |
| ![Profile](docs/screenshots/profile.jpg) | ![Post details](docs/screenshots/post.jpg) |

| Mobile feed | Mobile reels | Mobile profile |
| :---: | :---: | :---: |
| <img src="docs/screenshots/mobile-feed.jpg" alt="Mobile feed" width="250"> | <img src="docs/screenshots/mobile-reels.jpg" alt="Mobile reels" width="250"> | <img src="docs/screenshots/mobile-profile.jpg" alt="Mobile profile" width="250"> |

The accounts and artwork in these screenshots are made-up demo data.

## Getting started

### Requirements

- Node.js 20.19 or newer
- MongoDB, local or Atlas
- An [ImageKit](https://imagekit.io/) account for media, or `STORAGE_TYPE=local` to store files on disk

### Setup

```bash
git clone https://github.com/ParmodKumar28/Socialgram.git
cd Socialgram

cp server/.env.example server/.env
cp client/.env.example client/.env

npm install --prefix server
npm install --prefix client
```

Fill in `server/.env`:

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_Secret`, `JWT_Expire` | Login token signing secret and lifetime |
| `STORAGE_TYPE` | `imagekit` or `local` |
| `IMAGEKIT_PRIVATE_KEY` | Needed when storage is `imagekit` |
| `EMAIL_SERVICE`, `EMAIL`, `EMAIL_PASSWORD` | Account used to send emails |
| `CLIENT_URL` | Allowed frontend URLs, comma separated |

### Run

```bash
npm run dev --prefix server
```

This starts the API on `http://localhost:8000` and the app on `http://localhost:5173`.

### Deploy

Set `NODE_ENV=production` and `CLIENT_URL` on the server, and `VITE_BASE_URL_PROD` and `VITE_ENVIRONMENT=production` for the client build (`npm run build --prefix client`).

## Project structure

```text
client/src
├── components/   UI by feature (chat, post, reel, story, profile, ...)
├── hooks/        Shared logic for likes, comments, editing, chat and playback
├── pages/        Route screens
├── redux/        Store and slices
├── services/     API and socket clients
└── context/      Real-time connection provider

server/src
├── features/     chat, comments, followers, likes, posts, stories, user
├── middlewares/  Auth, rate limits, uploads
├── socket/       Socket.IO events
└── utils/        Errors, email, storage
```

## API

All routes are under `/api` and need a `Bearer` token, except sign up, sign in and password reset.

| Base path | Covers |
| --- | --- |
| `/user` | Sign up, sign in, profile, search, password reset, account deletion |
| `/post` | Feed, reels, create, edit, delete, save |
| `/comment` | Comments and replies |
| `/like` | Like, unlike, list likes |
| `/follower` | Follow, requests, followers, activity |
| `/story` | Stories, views, likes, replies |
| `/chat` | Conversations, messages, read status |

## Security

- Passwords and reset codes are stored hashed
- Ownership and privacy checks on protected resources, including real-time events
- Rate limits on sign in, password reset and content creation
- Upload type restrictions, `helmet` headers and a CORS allow list in production

Known limitations: login tokens are kept in `localStorage`, media is reachable by anyone who has its direct URL, and deleting an account does not remove its files from ImageKit.

## Author

Parmod Kumar · [@ParmodKumar28](https://github.com/ParmodKumar28)

## License

[ISC](LICENSE)

This is an educational project. It is not affiliated with or endorsed by Instagram or Meta.
