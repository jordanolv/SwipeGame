import type { Game } from '../types/index.js';

// Jeux mockés pour le développement
export const mockGames: Game[] = [
  {
    id: 1,
    name: "The Witcher 3: Wild Hunt",
    slug: "the-witcher-3-wild-hunt",
    background_image: "https://media.rawg.io/media/games/618/618c2031a07bbff6b4f611f10b6bcdbc.jpg",
    rating: 4.66,
    metacritic: 92,
    platforms: [
      { platform: { id: 4, name: "PC", slug: "pc" } },
      { platform: { id: 18, name: "PlayStation 4", slug: "playstation4" } },
      { platform: { id: 1, name: "Xbox One", slug: "xbox-one" } }
    ],
    genres: [
      { id: 4, name: "Action", slug: "action" },
      { id: 5, name: "RPG", slug: "role-playing-games-rpg" }
    ],
    short_screenshots: [
      { id: 1, image: "https://media.rawg.io/media/games/618/618c2031a07bbff6b4f611f10b6bcdbc.jpg" }
    ],
    playtime: 46
  },
  {
    id: 2,
    name: "Grand Theft Auto V",
    slug: "grand-theft-auto-v",
    background_image: "https://media.rawg.io/media/games/456/456dea5e1c7e3cd07060c14e96612001.jpg",
    rating: 4.47,
    metacritic: 97,
    platforms: [
      { platform: { id: 4, name: "PC", slug: "pc" } },
      { platform: { id: 18, name: "PlayStation 4", slug: "playstation4" } },
      { platform: { id: 1, name: "Xbox One", slug: "xbox-one" } }
    ],
    genres: [
      { id: 4, name: "Action", slug: "action" },
      { id: 3, name: "Adventure", slug: "adventure" }
    ],
    short_screenshots: [
      { id: 2, image: "https://media.rawg.io/media/games/456/456dea5e1c7e3cd07060c14e96612001.jpg" }
    ],
    playtime: 73
  },
  {
    id: 3,
    name: "Portal 2",
    slug: "portal-2",
    background_image: "https://media.rawg.io/media/games/328/3283617cb7d75d67257fc58339188742.jpg",
    rating: 4.61,
    metacritic: 95,
    platforms: [
      { platform: { id: 4, name: "PC", slug: "pc" } },
      { platform: { id: 18, name: "PlayStation 3", slug: "playstation3" } },
      { platform: { id: 1, name: "Xbox 360", slug: "xbox360" } }
    ],
    genres: [
      { id: 2, name: "Shooter", slug: "shooter" },
      { id: 7, name: "Puzzle", slug: "puzzle" }
    ],
    short_screenshots: [
      { id: 3, image: "https://media.rawg.io/media/games/328/3283617cb7d75d67257fc58339188742.jpg" }
    ],
    playtime: 11
  },
  {
    id: 4,
    name: "Red Dead Redemption 2",
    slug: "red-dead-redemption-2",
    background_image: "https://media.rawg.io/media/games/511/5118aff5091cb3efec399c808f8c598f.jpg",
    rating: 4.59,
    metacritic: 96,
    platforms: [
      { platform: { id: 4, name: "PC", slug: "pc" } },
      { platform: { id: 18, name: "PlayStation 4", slug: "playstation4" } },
      { platform: { id: 1, name: "Xbox One", slug: "xbox-one" } }
    ],
    genres: [
      { id: 4, name: "Action", slug: "action" },
      { id: 3, name: "Adventure", slug: "adventure" }
    ],
    short_screenshots: [
      { id: 4, image: "https://media.rawg.io/media/games/511/5118aff5091cb3efec399c808f8c598f.jpg" }
    ],
    playtime: 60
  },
  {
    id: 5,
    name: "Minecraft",
    slug: "minecraft",
    background_image: "https://media.rawg.io/media/games/b4e/b4e4c73d5aa4ec66bbf75375c4847a2b.jpg",
    rating: 4.43,
    metacritic: 83,
    platforms: [
      { platform: { id: 4, name: "PC", slug: "pc" } },
      { platform: { id: 18, name: "PlayStation 4", slug: "playstation4" } },
      { platform: { id: 1, name: "Xbox One", slug: "xbox-one" } },
      { platform: { id: 7, name: "Nintendo Switch", slug: "nintendo-switch" } }
    ],
    genres: [
      { id: 4, name: "Action", slug: "action" },
      { id: 3, name: "Adventure", slug: "adventure" }
    ],
    short_screenshots: [
      { id: 5, image: "https://media.rawg.io/media/games/b4e/b4e4c73d5aa4ec66bbf75375c4847a2b.jpg" }
    ],
    playtime: 100
  },
  {
    id: 6,
    name: "The Last of Us",
    slug: "the-last-of-us",
    background_image: "https://media.rawg.io/media/games/4be/4be6a6ad0364751a96229c56bf69be59.jpg",
    rating: 4.46,
    metacritic: 95,
    platforms: [
      { platform: { id: 18, name: "PlayStation 4", slug: "playstation4" } },
      { platform: { id: 4, name: "PC", slug: "pc" } }
    ],
    genres: [
      { id: 4, name: "Action", slug: "action" },
      { id: 3, name: "Adventure", slug: "adventure" }
    ],
    short_screenshots: [
      { id: 6, image: "https://media.rawg.io/media/games/4be/4be6a6ad0364751a96229c56bf69be59.jpg" }
    ],
    playtime: 15
  },
  {
    id: 7,
    name: "Elden Ring",
    slug: "elden-ring",
    background_image: "https://media.rawg.io/media/games/5ec/5ecac5cb026ec26a56efcc546364e348.jpg",
    rating: 4.48,
    metacritic: 96,
    platforms: [
      { platform: { id: 4, name: "PC", slug: "pc" } },
      { platform: { id: 18, name: "PlayStation 5", slug: "playstation5" } },
      { platform: { id: 1, name: "Xbox Series X", slug: "xbox-series-x" } }
    ],
    genres: [
      { id: 5, name: "RPG", slug: "role-playing-games-rpg" },
      { id: 4, name: "Action", slug: "action" }
    ],
    short_screenshots: [
      { id: 7, image: "https://media.rawg.io/media/games/5ec/5ecac5cb026ec26a56efcc546364e348.jpg" }
    ],
    playtime: 50
  },
  {
    id: 8,
    name: "God of War",
    slug: "god-of-war",
    background_image: "https://media.rawg.io/media/games/4be/4be6a6ad0364751a96229c56bf69be59.jpg",
    rating: 4.58,
    metacritic: 94,
    platforms: [
      { platform: { id: 18, name: "PlayStation 4", slug: "playstation4" } },
      { platform: { id: 4, name: "PC", slug: "pc" } }
    ],
    genres: [
      { id: 4, name: "Action", slug: "action" },
      { id: 3, name: "Adventure", slug: "adventure" }
    ],
    short_screenshots: [
      { id: 8, image: "https://media.rawg.io/media/games/4be/4be6a6ad0364751a96229c56bf69be59.jpg" }
    ],
    playtime: 21
  },
  {
    id: 9,
    name: "Hollow Knight",
    slug: "hollow-knight",
    background_image: "https://media.rawg.io/media/games/4cf/4cfc6b7f1850590a4634b08bfab308ab.jpg",
    rating: 4.41,
    metacritic: 87,
    platforms: [
      { platform: { id: 4, name: "PC", slug: "pc" } },
      { platform: { id: 18, name: "PlayStation 4", slug: "playstation4" } },
      { platform: { id: 7, name: "Nintendo Switch", slug: "nintendo-switch" } }
    ],
    genres: [
      { id: 83, name: "Platformer", slug: "platformer" },
      { id: 3, name: "Adventure", slug: "adventure" }
    ],
    short_screenshots: [
      { id: 9, image: "https://media.rawg.io/media/games/4cf/4cfc6b7f1850590a4634b08bfab308ab.jpg" }
    ],
    playtime: 20
  },
  {
    id: 10,
    name: "Hades",
    slug: "hades",
    background_image: "https://media.rawg.io/media/games/1f4/1f47a270b8f241e4676b14d39ec620f7.jpg",
    rating: 4.38,
    metacritic: 93,
    platforms: [
      { platform: { id: 4, name: "PC", slug: "pc" } },
      { platform: { id: 18, name: "PlayStation 5", slug: "playstation5" } },
      { platform: { id: 7, name: "Nintendo Switch", slug: "nintendo-switch" } }
    ],
    genres: [
      { id: 4, name: "Action", slug: "action" },
      { id: 51, name: "Indie", slug: "indie" }
    ],
    short_screenshots: [
      { id: 10, image: "https://media.rawg.io/media/games/1f4/1f47a270b8f241e4676b14d39ec620f7.jpg" }
    ],
    playtime: 30
  }
];
