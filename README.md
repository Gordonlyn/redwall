# RedWall

A mobile app for running a day with less noise: track focus and spending, check the world outside, then act on one task at a time. Built with React Native, Expo and TypeScript. The interface is in Chinese.

![Focus and budget, task list, and full-screen task timer](docs/screenshots.png)

## Features

- **Know yourself** (认识自己): a focus timer with daily totals and a 14-day history, plus a daily budget shown as a level that rises as you spend.
- **Know the world** (认识世界): local weather, a sunrise-to-sunset arc and clocks for six cities. You can also pick a screenshot from the photo library. Reading the screenshot's content is planned, not built.
- **Change the world** (改造世界): a task list with an archive. Starting a task opens a full-screen timer.
- A countdown to midnight stays on screen across the app.

## Architecture

| Path | Role |
| --- | --- |
| `app/` | Screens and navigation (Expo Router) |
| `components/` | Shared UI, including the SVG sun arc and the clock overlay |
| `context/FocusContext.tsx` | Timer state shared between screens |
| `lib/` | Local storage, weather, location and time helpers |

Focus time, spending and tasks are stored on the device with AsyncStorage. There is no account or backend.

Location for the weather comes from an IP lookup (ipwho.is, ipapi.co, GeoJS), falling back to device location with a place name from BigDataCloud. Those services see the device's IP address. Weather data is from [Open-Meteo](https://open-meteo.com/).

## Run

```
npm install
npx expo start
```

Then open it in Expo Go, a simulator or the browser. `npx tsc --noEmit` checks types.

## Status

Working MVP, version 1.0.0. Not published to an app store.

## Author

Yinan Gordon Liu
