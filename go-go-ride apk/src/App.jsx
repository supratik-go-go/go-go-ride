import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AdminLayout, AppLayout, AuthLayout, PublicLayout, ScrollToTop } from './layouts/Layouts'
import { GuestOnly, RequireAuth, RequireRole } from './layouts/guards'
import { LoadingSpinner } from './components/ui/LoadingSpinner'
import { NativeBridge } from './native/NativeBridge'
import { UpdatePrompt } from './native/UpdatePrompt'
import { PLAY_BUILD } from './native/platform'

// Every page is code-split so the first load (and the Android app start) stays small.
const p = (loader) => lazy(loader)

// public website
const Landing = p(() => import('./pages/public/Landing'))
const About = p(() => import('./pages/public/About'))
const Contact = p(() => import('./pages/public/Contact'))
const NotFound = p(() => import('./pages/public/NotFound'))

// signing in
const Login = p(() => import('./pages/auth/Login'))
const ForgotPassword = p(() => import('./pages/auth/ForgotPassword'))
const Register = p(() => import('./pages/auth/Register'))
const AdminLogin = p(() => import('./pages/auth/AdminLogin'))

// passenger app
const HowToUse = p(() => import('./pages/passenger/HowToUse'))
const Home = p(() => import('./pages/passenger/Home'))

// passenger: buses, stops, routes
const MyBus = p(() => import('./pages/passenger/buses/MyBus'))
const AddRouteInfo = p(() => import('./pages/passenger/buses/AddRouteInfo'))
const AddBusInfo = p(() => import('./pages/passenger/buses/AddBusInfo'))
const AddBusTicket = p(() => import('./pages/passenger/buses/AddBusTicket'))
const SearchResults = p(() => import('./pages/passenger/buses/SearchResults'))
const BusDetails = p(() => import('./pages/passenger/buses/BusDetails'))
const SetAlarm = p(() => import('./pages/passenger/buses/SetAlarm'))
const LiveTracking = p(() => import('./pages/passenger/buses/LiveTracking'))
const NearbyStops = p(() => import('./pages/passenger/buses/NearbyStops'))
const StopDetails = p(() => import('./pages/passenger/buses/StopDetails'))
const RoutesList = p(() => import('./pages/passenger/buses/RoutesList'))
const RouteDetails = p(() => import('./pages/passenger/buses/RouteDetails'))

// passenger: local vehicles
const RunningCar = p(() => import('./pages/passenger/vehicles/RunningCar'))
const LocalCars = p(() => import('./pages/passenger/vehicles/LocalCars'))
const LocalCarDetails = p(() => import('./pages/passenger/vehicles/LocalCarDetails'))

// passenger: games
const Game = p(() => import('./pages/passenger/games/Game'))
const OnlineRoom = p(() => import('./pages/passenger/games/OnlineRoom'))
const OfflineGame = p(() => import('./pages/passenger/games/OfflineGame'))
const PingBallGame = p(() => import('./pages/passenger/games/PingBallGame'))

// passenger: safety
const Emergency = p(() => import('./pages/passenger/safety/Emergency'))
const Sos = p(() => import('./pages/passenger/safety/Sos'))
const LiveLocation = p(() => import('./pages/passenger/safety/LiveLocation'))

// passenger: news
const DailyNews = p(() => import('./pages/passenger/news/DailyNews'))

// signed-in account area
const Profile = p(() => import('./pages/account/Profile'))
const EditProfile = p(() => import('./pages/account/EditProfile'))
const Bookings = p(() => import('./pages/account/Bookings'))
const BookingDetails = p(() => import('./pages/account/BookingDetails'))
const Alarms = p(() => import('./pages/account/Alarms'))
const Favorites = p(() => import('./pages/account/Favorites'))
const RecentSearches = p(() => import('./pages/account/RecentSearches'))
const Support = p(() => import('./pages/account/Support'))
const Settings = p(() => import('./pages/account/Settings'))
const Notifications = p(() => import('./pages/account/Notifications'))

// bus owner + driver
const MyBuses = p(() => import('./pages/owner/MyBuses'))
const BusForm = p(() => import('./pages/owner/BusForm'))
const MyCars = p(() => import('./pages/owner/MyCars'))

// admin
const TicketPhotos = p(() => import('./pages/admin/TicketPhotos'))
const RouteRequests = p(() => import('./pages/admin/RouteRequests'))
const PoliceNumbers = p(() => import('./pages/admin/PoliceNumbers'))
const ContentReports = p(() => import('./pages/admin/ContentReports'))
const MorningQuotes = p(() => import('./pages/admin/MorningQuotes'))
const Dashboard = p(() => import('./pages/admin/Dashboard'))
const AdminBuses = p(() => import('./pages/admin/Buses'))
const AdminBusImport = p(() => import('./pages/admin/BusImport'))
const BusRequests = p(() => import('./pages/admin/BusRequests'))
const AdminRoutes = p(() => import('./pages/admin/RoutesAdmin'))
const AdminStops = p(() => import('./pages/admin/StopsAdmin'))
const AdminTracking = p(() => import('./pages/admin/Tracking'))
const AdminRides = p(() => import('./pages/admin/Rides'))
const AdminLocalCars = p(() => import('./pages/admin/LocalCarsAdmin'))
const AdminUsers = p(() => import('./pages/admin/Users'))
const AdminBookings = p(() => import('./pages/admin/BookingsAdmin'))
const Reports = p(() => import('./pages/admin/Reports'))
const AdminNotifications = p(() => import('./pages/admin/NotificationsAdmin'))
const AdminSupport = p(() => import('./pages/admin/SupportAdmin'))
const AdminSettings = p(() => import('./pages/admin/SettingsAdmin'))
const AdminProfile = p(() => import('./pages/admin/AdminProfile'))

// phone settings
const ServerSettings = p(() => import('./native/AppSettings'))

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN']

export default function App() {
  return (
    <>
      <ScrollToTop />
      <NativeBridge />
      {!PLAY_BUILD && <UpdatePrompt />}
      <Suspense fallback={<LoadingSpinner fullPage label="" />}>
        <Routes>
          {/* public website */}
          <Route element={<PublicLayout />}>
            <Route index element={<Landing />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
          </Route>

          {/* auth */}
          <Route element={<AuthLayout />}>
            <Route element={<GuestOnly />}>
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="forgot-password" element={<ForgotPassword />} />
            </Route>
            <Route path="admin/login" element={<AdminLogin />} />
          </Route>

          {/* passenger app - browsing works signed out */}
          <Route element={<AppLayout />}>
            <Route path="home" element={<Home />} />
            <Route path="search" element={<SearchResults />} />
            <Route path="bus/:id" element={<BusDetails />} />
            <Route path="bus/:id/track" element={<LiveTracking />} />
            <Route path="stops" element={<NearbyStops />} />
            <Route path="stops/:id" element={<StopDetails />} />
            <Route path="routes" element={<RoutesList />} />
            <Route path="routes/:id" element={<RouteDetails />} />
            <Route path="running-car" element={<RunningCar />} />
            <Route path="local-cars" element={<LocalCars />} />
            <Route path="local-cars/:id" element={<LocalCarDetails />} />
            <Route path="game" element={<Game />} />
            <Route path="game/offline/:game" element={<OfflineGame />} />
            <Route path="emergency" element={<Emergency />} />
            <Route path="sos" element={<Sos />} />
            <Route path="add-bus" element={<AddBusInfo />} />
            <Route path="my-location" element={<LiveLocation />} />
            <Route path="how-to-use" element={<HowToUse />} />
            <Route path="news" element={<DailyNews />} />
            <Route path="server" element={<ServerSettings />} />

            <Route element={<RequireAuth />}>
              <Route path="bus/:id/alarm" element={<SetAlarm />} />
              <Route path="add-route" element={<AddRouteInfo />} />
              <Route path="add-bus/ticket" element={<AddBusTicket />} />
              <Route path="my-bus" element={<MyBus />} />
              <Route path="game/room/:id" element={<OnlineRoom />} />
              <Route path="game/pingball" element={<PingBallGame />} />
              <Route path="profile" element={<Profile />} />
              <Route path="profile/edit" element={<EditProfile />} />
              <Route path="bookings" element={<Bookings />} />
              <Route path="bookings/:id" element={<BookingDetails />} />
              <Route path="alarms" element={<Alarms />} />
              <Route path="favorites" element={<Favorites />} />
              <Route path="recent-searches" element={<RecentSearches />} />
              <Route path="support" element={<Support />} />
              <Route path="settings/*" element={<Settings />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="owner/buses" element={<MyBuses />} />
              <Route path="owner/buses/new" element={<BusForm />} />
              <Route path="owner/buses/:id/edit" element={<BusForm />} />
              <Route path="driver/cars" element={<MyCars />} />
            </Route>
          </Route>

          {/* admin panel */}
          <Route path="admin" element={<RequireRole roles={ADMIN_ROLES} loginPath="/admin/login" />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="buses" element={<AdminBuses />} />
              <Route path="buses/new" element={<BusForm admin />} />
              <Route path="buses/import" element={<AdminBusImport />} />
              <Route path="buses/:id/edit" element={<BusForm admin />} />
              <Route path="bus-requests" element={<BusRequests />} />
              <Route path="route-requests" element={<RouteRequests />} />
              <Route path="police-numbers" element={<PoliceNumbers />} />
              <Route path="content-reports" element={<ContentReports />} />
              <Route path="morning-quotes" element={<MorningQuotes />} />
              <Route path="ticket-photos" element={<TicketPhotos />} />
              <Route path="routes" element={<AdminRoutes />} />
              <Route path="stops" element={<AdminStops />} />
              <Route path="tracking" element={<AdminTracking />} />
              <Route path="rides" element={<AdminRides />} />
              <Route path="local-cars" element={<AdminLocalCars />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="reports" element={<Reports />} />
              <Route path="notifications" element={<AdminNotifications />} />
              <Route path="support" element={<AdminSupport />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="profile" element={<AdminProfile />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  )
}
