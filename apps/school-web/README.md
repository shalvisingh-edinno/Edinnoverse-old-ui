# Edinnoverse Student LMS

A comprehensive Learning Management System (LMS) built for students in the Edinnoverse platform. This interactive web application provides an engaging learning experience with modern UI/UX design, inspired by mobile app interfaces.

## 🚀 Features

### 🎯 Core Functionality
- **Interactive Dashboard**: Personalized learning dashboard with progress tracking
- **Chapter-based Learning**: Structured courses with 10 comprehensive chapters
- **Multi-format Content**: Video lessons, interactive e-books, and quizzes
- **Progress Tracking**: Detailed analytics and learning statistics
- **Domain-specific Learning**: 7 learning domains (Agri-Tech, Defence, Aerospace, etc.)

### 📱 User Interface
- **Modern Design**: Clean, responsive interface with gradient backgrounds
- **Mobile-first Approach**: UI optimized for both desktop and mobile devices
- **Interactive Elements**: Hover states, transitions, and micro-interactions
- **Accessibility**: Semantic HTML and ARIA-friendly components
- **Dark Mode Support**: Available in e-book reader for comfortable reading

### 🎨 Design System
- **Color Palette**: Orange/Blue gradient theme matching Edinnoverse branding
- **Typography**: System fonts for optimal readability
- **Components**: Reusable UI components with consistent styling
- **Icons**: Comprehensive icon library from Lucide React

## 🛠 Technology Stack

- **Framework**: Next.js 14 with TypeScript
- **Styling**: Tailwind CSS with custom gradients
- **Icons**: Lucide React icon library
- **Components**: Custom React components with shadcn/ui inspiration
- **State Management**: React hooks for local state
- **Build Tool**: Turbo (monorepo setup)

## 📁 Project Structure

```
src/
├── app/
│   └── lms/
│       └── page.tsx              # Main LMS application entry point
├── components/
│   ├── icons/
│   │   └── index.ts              # Centralized icon exports
│   ├── ui/
│   │   ├── Button.tsx            # Reusable button component
│   │   ├── Card.tsx              # Card component with variants
│   │   └── Progress.tsx          # Progress bar component
│   └── LMS/
│       ├── LoginScreen.tsx       # Authentication screen
│       ├── DashboardScreen.tsx   # Main student dashboard
│       ├── ChapterScreen.tsx     # Chapter detail view
│       ├── VideoScreen.tsx       # Video player interface
│       ├── EbookScreen.tsx        # Interactive e-book reader
│       ├── QuizScreen.tsx         # Quiz system with scoring
│       └── MySpaceScreen.tsx      # Progress tracking dashboard
```

## 🎓 Learning Content

### Available Chapters
1. **Intro to Robotics** - Basic concepts and fundamentals
2. **Basic Electronics** - Electronic components and circuits
3. **Smart Sensors** - Sensor technologies and applications
4. **Automation Basics** - Automation principles and systems
5. **Defence Robotics** - Security and military applications
6. **Aerospace Bots** - Space and aviation robotics
7. **IT & Data** - Information technology applications
8. **Health Tech Bots** - Medical and healthcare robotics
9. **AI Foundations** - Artificial intelligence concepts
10. **Capstone Projects** - Final projects and assessments

### Learning Domains
- Agri-Tech
- Smart Infra & Automation
- Automotive Tech
- Defence & Security
- Aerospace & Astronomy
- Information & Technology
- Health Tech

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or pnpm
- Modern web browser

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd edinnoverse/apps/school-web
```

2. Install dependencies:
```bash
npm install
# or
pnpm install
```

3. Run the development server:
```bash
npm run dev
# or
pnpm dev
```

4. Open [http://localhost:3000/login](http://localhost:3000/login) in your browser

## 📱 Usage

### For Students
1. **Login**: Use the login screen to access the platform
2. **Dashboard**: View your progress and continue learning
3. **Chapters**: Navigate through course chapters
4. **Content**: Watch videos, read e-books, take quizzes
5. **Progress**: Track your learning in "My Space"

### Navigation
- **Home Button**: Return to main dashboard
- **My Space**: View detailed progress and achievements
- **Profile Menu**: Access settings and logout
- **Chapter Navigation**: Browse between topics and domains

## 🎯 Key Features Explained

### Interactive Dashboard
- Personalized greeting and progress overview
- Continue learning card with quick resume
- Chapter grid with progress indicators
- Domain interests selection

### Video Learning
- Responsive video player interface
- Playback controls and progress tracking
- Related videos sidebar
- Transcript and resource tabs

### E-book Reader
- Page-by-page navigation
- Adjustable font sizes
- Dark/light mode toggle
- Search functionality
- Bookmark and sharing options

### Quiz System
- Interactive multiple-choice questions
- Immediate feedback with explanations
- Progress tracking
- Score calculation and achievements
- Retake options

### Progress Tracking
- Learning statistics and analytics
- Domain-wise progress breakdown
- Achievement system
- Learning streaks
- Recent activity timeline

## 🔧 Customization

### Theme Customization
Update the color scheme by modifying Tailwind CSS configuration:
```css
:root {
  --primary: #ff8a1f;
  --primary-dark: #e56f03;
  --accent-blue: #2357ff;
  --bg: #f5f7ff;
}
```

### Adding New Chapters
1. Update the chapters array in `page.tsx`
2. Add corresponding topics and content
3. Update progress tracking logic

### Component Styling
All components use Tailwind CSS classes. Customize by:
- Modifying `tailwind.config.ts`
- Adding utility classes to components
- Creating custom CSS variants

## 🚀 Deployment

### Build for Production
```bash
npm run build
# or
pnpm build
```

### Start Production Server
```bash
npm run start
# or
pnpm start
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 Future Enhancements

- [ ] Real-time collaboration features
- [ ] Offline content support
- [ ] Advanced analytics dashboard
- [ ] Gamification elements
- [ ] Social learning features
- [ ] Mobile app integration
- [ ] AI-powered recommendations
- [ ] Certificate generation
- [ ] Multi-language support
- [ ] Accessibility improvements

## 🐛 Troubleshooting

### Common Issues
- **Build Errors**: Ensure all dependencies are installed
- **Styling Issues**: Check Tailwind CSS configuration
- **Import Errors**: Verify file paths and exports
- **Performance Issues**: Optimize images and components

### Getting Help
- Check the console for error messages
- Review component props and state
- Verify Tailwind class names
- Test in different browsers

## 📄 License

This project is part of the Edinnoverse platform. See the main repository for licensing information.

## 🙏 Acknowledgments

- Lucide React for the comprehensive icon library
- Tailwind CSS for the utility-first CSS framework
- Next.js team for the excellent React framework
- Edinno Tech Labs for the platform vision and guidance

---

**Built with ❤️ for the future of education**
