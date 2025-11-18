# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **WeChat Mini Program (微信小程序)** project with a standard structure. The project uses the native Mini Program framework with Glass-Easel component framework.

**AppID**: wx68cb5c5c294a1470

## Project Structure

```
cf_mp/
├── app.js                 # Application entry point with lifecycle hooks
├── app.json              # Global configuration (pages, window, style)
├── app.wxss              # Global styles
├── pages/                # All Mini Program pages
│   ├── index/           # Home page
│   │   ├── index.js     # Page logic
│   │   ├── index.wxml   # Page structure
│   │   ├── index.wxss   # Page styles
│   │   └── index.json   # Page config
│   └── logs/            # Logs page
│       └── ...
├── utils/               # Utility functions
│   └── util.js         # Time formatting utilities
├── project.config.json  # WeChat DevTools configuration
└── sitemap.json        # Search engine indexing rules
```

## Development Commands

### Opening the Project in WeChat DevTools

**macOS**:
```bash
/Applications/wechatwebdevtools.app/Contents/MacOS/cli open --project "/Users/jimmy/work/cf_mp"
```

**Windows**:
```bash
"C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat" open --project "项目根目录路径"
```

### Preview and Testing
- Open the project in WeChat DevTools for real-time preview
- Use the built-in simulator or scan QR code for mobile device testing
- Check console logs in the DevTools debugger

## Code Architecture

### Application Lifecycle (app.js)
- `onLaunch()`: Initializes app, handles wx.login() and local storage
- `globalData`: Stores app-wide data like userInfo

### Page Structure Pattern
Each page follows the standard Mini Program structure:
1. **`.wxml`** - UI structure (similar to HTML but uses Mini Program components)
2. **`.wxss`** - Styling (similar to CSS with rpx responsive units)
3. **`.js`** - Page logic using `Page()` constructor with lifecycle methods:
   - `data`: Page data object
   - `onLoad()`: Page initialization
   - Event handlers (e.g., `bindViewTap`, `onChooseAvatar`)
4. **`.json`** - Page-specific configuration

### User Profile Handling
The index page implements two methods for user profile:
- Modern approach: Avatar chooser (`chooseAvatar`) + nickname input (requires base lib 2.10.4+)
- Legacy approach: `getUserProfile()` API for explicit user consent

### Navigation
- Use `wx.navigateTo()` for page navigation
- Example: `wx.navigateTo({ url: '../logs/logs' })`

### Data Storage
- Uses `wx.getStorageSync()` and `wx.setStorageSync()` for local storage
- Example in app.js: Storing visit logs array

## Important Configuration Details

### project.config.json
- Uses ES6 transpilation (`"es6": true`)
- Minification enabled for production (`"minified": true`)
- Component framework: Glass-Easel
- Compiler uses trial library version
- Code splitting enabled (`"lazyCodeLoading": "requiredComponents"`)

### app.json
- Style version: v2 (`"style": "v2"`)
- Glass-Easel component framework enabled
- Pages must be registered in the `pages` array before use

## Development Best Practices

### Adding New Pages
1. Create new directory under `pages/`
2. Add all four files (.js, .wxml, .wxss, .json)
3. Register page path in `app.json` pages array
4. First page in array becomes the home page

### Authentication
- Mini Programs have native authentication via `wx.login()`
- No need for separate auth SDK - use built-in APIs
- Get user OpenID through backend service with wx.login() code

### Styling
- Use `rpx` units for responsive design (750rpx = screen width)
- Global styles in `app.wxss`, page-specific in individual `.wxss`
- WeChat UI component library available

### API Usage
- All WeChat APIs use `wx.*` namespace
- Check API compatibility with `wx.canIUse()`
- Handle success/fail callbacks for async operations

## Testing Strategy

- Test on multiple device types using WeChat DevTools simulator
- Verify compatibility with different base library versions
- Test network conditions (slow 3G, offline scenarios)
- Validate user authorization flows work correctly

## Programing Guidelines
- 不要过度设计
- 注重代码质量