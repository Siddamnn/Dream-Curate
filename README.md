# DreamCurate 🌿

**Curate your learning journey with educational videos organized by duration.**

DreamCurate is a minimalistic YouTube curation platform designed specifically for learners. It helps you discover high-quality educational content without distractions, organizing videos by duration so you can find the perfect content that fits your available time.

## ✨ Features

- **Duration-Based Organization**: Videos are automatically categorized into 5 time slots:
  - Very Short (< 15 minutes)
  - Short (15-30 minutes) 
  - Medium (30 minutes - 1 hour)
  - Long (1-2 hours)
  - Very Long (2+ hours)

- **Educational Focus**: Smart filtering prioritizes educational channels and content
- **Distraction-Free Interface**: Clean, minimal design without YouTube's distracting elements
- **Privacy-Enhanced Embeds**: Uses YouTube's privacy-enhanced mode
- **Search History**: Quick access to your recent searches
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- YouTube Data API v3 key

### Setup

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd dreamcurate
   npm install
   ```

2. **Configure YouTube API:**
   - Get a YouTube Data API v3 key from [Google Cloud Console](https://console.cloud.google.com/)
   - Copy `.env.example` to `.env.local`
   - Add your API key:
     ```
     NEXT_PUBLIC_YOUTUBE_API_KEY=your_api_key_here
     ```

3. **Run the application:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🎯 How It Works

1. **Search**: Enter any educational topic in the search bar
2. **Discover**: DreamCurate finds and filters educational videos from YouTube
3. **Choose**: Select videos based on your available time from the organized categories
4. **Learn**: Watch embedded videos without YouTube's distracting interface

## 🛠 Built With

- **Next.js 15** - React framework for production
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS framework
- **YouTube Data API v3** - Video search and metadata
- **Axios** - HTTP client for API requests

## 📱 Browser Support

DreamCurate works on all modern browsers including:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 🔒 Privacy

- Uses YouTube's privacy-enhanced embed mode
- No user data collection or tracking
- Search history stored locally in your browser
- No cookies or external analytics

## 📄 License

This project is licensed under the MIT License.

---

**Ready to curate your learning journey?** Start exploring educational content organized just for you! 🌱
