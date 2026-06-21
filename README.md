### **Project Title**
**ZuumApp - An On-Demand Logistics & Delivery Mobile Platform** 🚚

### **Headline / One-Liner**
A modern cross-platform mobile application that connects fleet managers, owner-operators, and drivers directly with shippers to manage, track, and streamline freight deliveries.

### **Project Description**

ZuumApp is a fully functional logistics and delivery application built with React Native (Expo). It aims to digitize the entire freight delivery process, allowing users to focus on safe and efficient delivery without the hassle of check calls, manual billing, and pricing negotiations.

The app features a complete user authentication system, dynamic ride booking, payment card management, and role-based navigation for both passengers and drivers.

### **Key Features**

*   **🔐 User Authentication & Profiles:** Secure user registration and sign-in using Supabase, including Google OAuth 2.0 integration.
*   **👤 Role-Based Access Control:** Dedicated onboarding flows and user interfaces for **Passengers** and **Drivers**.
*   **💳 Payment Card Management:** Users can securely add, view, set default, and remove payment cards associated with their profile.
*   **📍 Ride & Delivery Booking:** A comprehensive booking flow for creating, managing, and viewing trip history.
*   **🗺️ Real-Time Location Services:** Integrated with Google Maps APIs to provide location tracking and mapping functionalities for rides and deliveries.
*   **📦 Digital Document Management:** (Future enhancement) Ability to manage and upload necessary documents, streamlining back-office tasks.
*   **🖥️ Cross-Platform:** Built with Expo to run on both iOS and Android from a single codebase.

### **Tech Stack**

*   **Framework:** Expo (React Native)
*   **Language:** TypeScript
*   **Backend & Auth:** Supabase (PostgreSQL, Authentication, Storage)
*   **Maps & Location:** Google Maps API / React Native Maps
*   **Navigation:** Expo Router (File-Based Routing)
*   **OAuth:** `expo-web-browser` & `expo-linking` for Google Sign-In
*   **State Management:** React Context API (`AuthContext`, etc.)
*   **Storage:** AsyncStorage (for secure, persistent sessions)

### **Prerequisites**

Before you begin, ensure you have the following installed:

*   Node.js (v16 or later)
*   npm or Yarn
*   Expo CLI (`npm install -g expo-cli`)
*   A Supabase project with the required tables (`profiles`, `cards`, `bookings`).
*   Google Maps API Key and Google OAuth credentials.
*   A physical device or emulator for testing.

### **Quick Setup**

Follow these steps to get the development environment running:

1.  **Clone the repository**
    ```bash
    git clone https://github.com/Emmanuel8577/ZuumApp.git
    cd ZuumApp
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Configure Environment Variables**
    Create a `.env` file in the root directory and add your specific keys:
    ```
    EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
    EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
    GOOGLE_MAPS_API_KEY=your_google_maps_api_key
    ```

4.  **Start the app**
    ```bash
    npx expo start
    ```
    Use the Expo Go app to scan the QR code and run the app on your device, or press `a`/`i` to run on an Android/iOS emulator.

### **Project Structure**

An overview of the core directories:

```
├── app/                    # Expo Router screens and layouts
│   ├── Auth/               # Sign-in, Sign-up, Recovery screens
│   ├── auth/               # OAuth callback handler
│   ├── (tabs)/             # Main passenger app tabs
│   └── (driver-tabs)/      # Main driver app tabs
├── assets/                 # Images, icons, fonts
├── components/             # Reusable UI components
├── contexts/               # React Context providers (e.g., AuthContext)
└── utils/                  # Utility functions and Supabase client
```

### **API & Backend Integration**

The app uses **Supabase** as the primary backend. The main data models are:

*   **Users:** Managed by Supabase Auth. Profiles are stored in a `profiles` table.
*   **Bookings:** All ride and delivery requests are stored in a `bookings` table.
*   **Cards:** Payment method details are linked to the user's `cards` table.

All API calls are encapsulated within the `AuthContext` and relevant service files.

### **Contributing**

We welcome contributions! If you'd like to improve the app, please follow these steps:

1.  Fork the Project
2.  Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the Branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

### **License**

Distributed under the MIT License.

### **Contact**

Zuum Team - [dev@zuumapp.com](mailto:dev@zuumapp.com)

Project Link: [https://github.com/Emmanuel8577/ZuumApp](https://github.com/yourusername/ZuumApp)

---

### **Live Demo or Screenshots**

Consider adding a GIF or a few screenshots in this section to visually showcase the app's interface (e.g., home screen, booking flow, driver dashboard).
