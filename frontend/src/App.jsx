import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AccessProvider } from './context/AccessContext'
import ThemeProvider from './theme/ThemeProvider'
import { ToastProvider } from './context/ToastContext'
import ProtectedRoute from './components/ProtectedRoute'
import PortalShell from './components/PortalShell'
import Landing from './pages/Landing'
import AboutStory from './pages/public/AboutStory'
import HowItWorksJourney from './pages/public/HowItWorksJourney'
import FeaturesShowcase from './pages/public/FeaturesShowcase'
import SafetyTrust from './pages/public/SafetyTrust'
import CommunityBelonging from './pages/public/CommunityBelonging'
import Experiences from './pages/Experiences'
import Bookings from './pages/Bookings'
import ExperiencesExplore from './pages/ExperiencesExplore'
import ExperienceDetailPage from './pages/ExperienceDetailPage'
import PlaceDetail from './pages/PlaceDetail'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import ChangePassword from './pages/ChangePassword'
import Signup from './pages/Signup'
import Register from './pages/Register'
import VerifyEmail from './pages/VerifyEmail'
import VerifyPhone from './pages/VerifyPhone'
import SetupFlow from './pages/setup/SetupFlow'
import MemberProfile from './pages/MemberProfile'
import ReferralBridge from './components/ReferralBridge'
import MemberDashboard from './pages/MemberDashboard'
import DiscoverPeople from './pages/DiscoverPeople'
import SearchResults from './pages/SearchResults'
import Profile from './pages/Profile'
import Introduction from './pages/Introduction'
import Connection from './pages/Connection'
import MessageThread from './pages/MessageThread'
import Marketplace from './pages/Marketplace'
import Communities from './pages/Communities'
import Hubs from './pages/Hubs'
import Events from './pages/Events'
import Subscription from './pages/Subscription'
import Notifications from './pages/Notifications'
import Moments from './pages/Moments'
import Matches from './pages/Matches'
import Settings from './pages/Settings'
import SafetyCenter from './pages/SafetyCenter'
import Reports from './pages/Reports'
import HelpCenter from './pages/HelpCenter'
import Preferences from './pages/Preferences'
import Passport from './pages/Passport'
import RoadManager from './pages/RoadManager'
import RewardsHub from './pages/rewards/RewardsHub'
import GroupChat from './pages/GroupChat'
import RoadCards from './pages/rewards/RoadCards'
import RoadEvents from './pages/rewards/RoadEvents'
import FantasyHome from './pages/fantasy/FantasyHome'
import FantasyBrowse from './pages/fantasy/FantasyBrowse'
import FantasyDetail from './pages/fantasy/FantasyDetail'
import FantasyEditor from './pages/fantasy/FantasyEditor'
import FantasyMine from './pages/fantasy/FantasyMine'
import FantasySaved from './pages/fantasy/FantasySaved'
import FantasyInvitations from './pages/fantasy/FantasyInvitations'
import FantasyProfile from './pages/fantasy/FantasyProfile'
import FantasyJournal from './pages/fantasy/FantasyJournal'
import FantasyCollections from './pages/fantasy/FantasyCollections'
import FantasyPlanner from './pages/fantasy/FantasyPlanner'
import FantasyMatches from './pages/fantasy/FantasyMatches'
import FantasyAssistant from './pages/fantasy/FantasyAssistant'
import FantasySafety from './pages/fantasy/FantasySafety'
import ErrorBoundary from './components/ErrorBoundary'
import ScrollToTopButton from './components/ScrollToTopButton'

// Provider / organization
import ProviderPortalLayout from './pages/provider/ProviderPortalLayout'
import ProviderDashboard from './pages/provider/ProviderDashboard'
import ProviderOnboarding from './pages/provider/ProviderOnboarding'
import MyListings from './pages/provider/MyListings'
import ProviderExperiences from './pages/provider/ProviderExperiences'
import MyBookings from './pages/provider/MyBookings'
import ProviderSafetyCenter from './pages/provider/SafetyCenter'
import MyReviews from './pages/provider/MyReviews'
import MyEarnings from './pages/provider/MyEarnings'
import OrganizationPortalLayout from './pages/organization/OrganizationPortalLayout'
import OrganizationOnboarding from './pages/organization/OrganizationOnboarding'
import ManagedProfiles from './pages/organization/ManagedProfiles'
import OrganizationListings from './pages/organization/OrganizationListings'
import OrganizationAvailability from './pages/organization/OrganizationAvailability'
import OrganizationBookings from './pages/organization/OrganizationBookings'
import OrganizationSafety from './pages/organization/OrganizationSafety'
import OrganizationStaff from './pages/organization/OrganizationStaff'
import OrganizationEarnings from './pages/organization/OrganizationEarnings'
import OrganizationReviews from './pages/organization/OrganizationReviews'
import OrganizationDashboard from './pages/organization/OrganizationDashboard'
import OrgPlaceholder from './pages/organization/OrgPlaceholder'

// Admin
import RewardsAdmin from './pages/admin/rewards/RewardsAdmin'
import AdminLayout from './layouts/AdminLayout'
import AdminDashboard from './pages/admin/Dashboard'
import AdminUsers from './pages/admin/Users'
import AdminUserDetail from './pages/admin/UserDetail'
import AdminMediaModeration from './pages/admin/profiles/MediaModerationQueue'
import AdminVerification from './pages/admin/profiles/VerificationManagement'
import AdminMatches from './pages/admin/connections/MatchesConnections'
import AdminAbuseQueue from './pages/admin/connections/IntroductionsAbuseQueue'
import AdminMatchWeights from './pages/admin/matching/MatchWeights'
import AdminSpotCheck from './pages/admin/matching/SpotCheck'
import AdminDiscovery from './pages/admin/discovery/DiscoveryConfig'
import AdminMoments from './pages/admin/moments/MomentsModeration'
import AdminListings from './pages/admin/ComingSoon'
import AdminProviders from './pages/admin/marketplace/ProvidersPage'
import AdminProviderListings from './pages/admin/marketplace/ProviderListings'
import AdminPartnerApplications from './pages/admin/partners/PartnerApplications'
import AdminCategories from './pages/admin/marketplace/CategoryPolicyPage'
import AdminBookings from './pages/admin/bookings/BookingsOverview'
import AdminPayments from './pages/admin/payments/PaymentsPage'
import AdminReviews from './pages/admin/reviews/ReviewsPage'
import AdminReports from './pages/admin/reports/ReportsPage'
import AdminSafety from './pages/admin/safety/SafetyCenter'
import AdminCompliance from './pages/admin/Compliance'
import AdminOrganizations from './pages/admin/Organizations'
import AdminPrivacy from './pages/admin/privacy/PrivacyGovernance'
import AdminSubscriptions from './pages/admin/subscriptions/SubscriptionsPage'
import AdminNotifications from './pages/admin/notifications/NotificationsPage'
import AdminContent from './pages/admin/content/ContentManagementPage'
import AdminLandingContent from './pages/admin/content/LandingContentPage'
import AdminHeroImages from './pages/admin/content/HeroImagesPage'
import AdminFaqs from './pages/admin/content/FaqsPage'
import AdminChatbot from './pages/admin/content/ChatbotPage'
import AdminAuthImages from './pages/admin/content/AuthImagesPage'
import AdminSupportInbox from './pages/admin/support/SupportInboxPage'
import AdminActivities from './pages/admin/community/ActivitiesPage'
import AdminAuditLog from './pages/admin/audit/AuditLogPage'
import AdminAnalytics from './pages/admin/Analytics'
import AdminAdminUsers from './pages/admin/AdminUsers'
import AdminSettings from './pages/admin/SystemSettings'

// Mega-expansion pages (moved up from bottom of file — were previously used before being imported)
import CityHubs from './pages/CityHubs'
import CityHubDetail from './pages/CityHubDetail'
import WalletsPage from './pages/WalletsPage'
import AdvertisementPage from './pages/AdvertisementPage'
import PassportPage from './pages/PassportPage'
import SafetyReportPage from './pages/SafetyReportPage'
import CrimePunishmentPolicy from './pages/CrimePunishmentPolicy'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AccessProvider>
          <ToastProvider>
            <ErrorBoundary>
              <ReferralBridge />
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/about" element={<AboutStory />} />
                <Route path="/how-it-works" element={<HowItWorksJourney />} />
                <Route path="/features" element={<FeaturesShowcase />} />
                <Route path="/safety-center" element={<SafetyTrust />} />
                <Route path="/community" element={<CommunityBelonging />} />

                <Route path="/experiences/browse" element={<ExperiencesExplore />} />
                <Route path="/experiences/browse/:id" element={<ExperienceDetailPage />} />
                {/* Legacy misspelled alias — same catalogue so old links keep working */}
                <Route path="/exprience/browse" element={<ExperiencesExplore />} />
                <Route path="/exprience/browse/:id" element={<ExperienceDetailPage />} />
                <Route path="/places/:slug" element={<PlaceDetail />} />

                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/signup" element={<Signup />} />

                <Route path="/setup" element={<ProtectedRoute />}>
                  <Route index element={<SetupFlow />} />
                </Route>

                <Route
                  path="/change-password"
                  element={
                    <ProtectedRoute>
                      <ChangePassword />
                    </ProtectedRoute>
                  }
                />

                <Route element={<ProtectedRoute />}>
                  <Route element={<PortalShell />}>
                    <Route path="/dashboard" element={<MemberDashboard />} />
                    <Route path="/matches" element={<Matches />} />
                    <Route path="/discover" element={<DiscoverPeople />} />
                    {/* Only one /member/:id route now */}
                    <Route path="/member/:id" element={<MemberProfile />} />
                    <Route path="/moments" element={<Moments />} />
                    <Route path="/search" element={<SearchResults />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/introduction" element={<Introduction />} />
                    <Route path="/connection" element={<Connection />} />
                    <Route path="/messages/:id" element={<MessageThread />} />
                    <Route path="/marketplace" element={<Marketplace />} />
                    <Route path="/experiences" element={<Experiences />} />
                    <Route path="/events" element={<Events />} />
                    <Route path="/bookings" element={<Bookings />} />
                    <Route path="/communities" element={<Communities />} />
                    <Route path="/hubs" element={<Hubs />} />
                    <Route path="/group-chats" element={<GroupChat />} />
                    <Route path="/group-chats/:id" element={<GroupChat />} />
                    <Route path="/city-hubs" element={<CityHubs />} />
                    <Route path="/city-hubs/:slug" element={<CityHubDetail />} />
                    <Route path="/wallets" element={<WalletsPage />} />
                    <Route path="/discover/advertisement" element={<AdvertisementPage />} />
                    <Route path="/advertisement" element={<AdvertisementPage />} />
                    <Route path="/passport" element={<PassportPage />} />
                    <Route path="/safety/report" element={<SafetyReportPage />} />
                    <Route path="/safety/crime-punishment" element={<CrimePunishmentPolicy />} />
                    <Route path="/rewards" element={<RewardsHub />} />
                    <Route path="/rewards/cards" element={<RoadCards />} />
                    <Route path="/rewards/events" element={<RoadEvents />} />
                    <Route path="/subscription" element={<Subscription />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/verify-phone" element={<VerifyPhone />} />
                    <Route path="/safety" element={<SafetyCenter />} />
                    <Route path="/support/reports" element={<Reports />} />
                    <Route path="/support/help" element={<HelpCenter />} />
                    <Route path="/preferences" element={<Preferences />} />
                    {/* Removed duplicate /passport (already mapped above to PassportPage) */}
                    <Route path="/road-manager" element={<RoadManager />} />
                    <Route path="/fantasy" element={<FantasyHome />} />
                    <Route path="/fantasy/browse" element={<FantasyBrowse />} />
                    <Route path="/fantasy/category/:slug" element={<FantasyBrowse />} />
                    <Route path="/fantasy/new" element={<FantasyEditor />} />
                    <Route path="/fantasy/edit/:id" element={<FantasyEditor />} />
                    <Route path="/fantasy/mine" element={<FantasyMine />} />
                    <Route path="/fantasy/saved" element={<FantasySaved />} />
                    <Route path="/fantasy/invitations" element={<FantasyInvitations />} />
                    <Route path="/fantasy/profile" element={<FantasyProfile />} />
                    <Route path="/fantasy/journal" element={<FantasyJournal />} />
                    <Route path="/fantasy/collections" element={<FantasyCollections />} />
                    <Route path="/fantasy/planner" element={<FantasyPlanner />} />
                    <Route path="/fantasy/matches" element={<FantasyMatches />} />
                    <Route path="/fantasy/assistant" element={<FantasyAssistant />} />
                    <Route path="/fantasy/safety" element={<FantasySafety />} />
                    <Route path="/fantasy/experience/:id" element={<FantasyDetail />} />
                  </Route>
                </Route>

                <Route path="/provider" element={<ProtectedRoute require="provider" />}>
                  <Route element={<ProviderPortalLayout />}>
                    <Route index element={<ProviderDashboard />} />
                    <Route path="dashboard" element={<ProviderDashboard />} />
                    <Route path="onboarding" element={<ProviderOnboarding />} />
                    <Route path="listings" element={<MyListings />} />
                    <Route path="experiences" element={<ProviderExperiences />} />
                    <Route path="bookings" element={<MyBookings />} />
                    <Route path="reviews" element={<MyReviews />} />
                    <Route path="earnings" element={<MyEarnings />} />
                    <Route path="safety" element={<ProviderSafetyCenter />} />
                  </Route>
                </Route>

                <Route path="/admin" element={<ProtectedRoute requireAdmin />}>
                  <Route element={<AdminLayout />}>
                    <Route path="dashboard" element={<AdminDashboard />} />
                    <Route path="users" element={<AdminUsers />} />
                    <Route path="users/:id" element={<AdminUserDetail />} />
                    <Route path="profiles/media" element={<AdminMediaModeration />} />
                    <Route path="profiles/verifications" element={<AdminVerification />} />
                    <Route path="connections" element={<AdminMatches />} />
                    <Route path="connections/abuse-queue" element={<AdminAbuseQueue />} />
                    <Route path="match-weights" element={<AdminMatchWeights />} />
                    <Route path="spot-check" element={<AdminSpotCheck />} />
                    <Route path="discovery" element={<AdminDiscovery />} />
                    <Route path="moments" element={<AdminMoments />} />
                    <Route path="listings" element={<AdminListings />} />
                    <Route path="listings/providers" element={<AdminProviders />} />
                    <Route path="listings/providers/:id" element={<AdminProviderListings />} />
                    <Route path="partners" element={<AdminPartnerApplications />} />
                    <Route path="listings/categories" element={<AdminCategories />} />
                    <Route path="bookings" element={<AdminBookings />} />
                    <Route path="payments" element={<AdminPayments />} />
                    <Route path="reviews" element={<AdminReviews />} />
                    <Route path="reports" element={<AdminReports />} />
                    <Route path="safety" element={<AdminSafety />} />
                    <Route path="compliance" element={<AdminCompliance />} />
                    <Route path="organizations" element={<AdminOrganizations />} />
                    <Route path="privacy" element={<AdminPrivacy />} />
                    <Route path="subscriptions" element={<AdminSubscriptions />} />
                    <Route path="notifications" element={<AdminNotifications />} />
                    <Route path="content" element={<AdminContent />} />
                    <Route path="landing-content" element={<AdminLandingContent />} />
                    <Route path="content/hero" element={<AdminHeroImages />} />
                    <Route path="content/faqs" element={<AdminFaqs />} />
                    <Route path="content/chatbot" element={<AdminChatbot />} />
                    <Route path="profiles/auth-images" element={<AdminAuthImages />} />
                    <Route path="support/inbox" element={<AdminSupportInbox />} />
                    <Route path="community/activities" element={<AdminActivities />} />
                    <Route path="audit-log" element={<AdminAuditLog />} />
                    <Route path="analytics" element={<AdminAnalytics />} />
                    <Route path="rewards" element={<RewardsAdmin />} />
                    <Route path="admin-users" element={<AdminAdminUsers />} />
                    <Route path="settings" element={<AdminSettings />} />
                  </Route>
                </Route>

                <Route path="/organization" element={<ProtectedRoute require="organization" />}>
                  <Route element={<OrganizationPortalLayout />}>
                    <Route index element={<OrganizationDashboard />} />
                    <Route path="dashboard" element={<OrganizationDashboard />} />
                    <Route path="profile" element={<OrganizationOnboarding />} />
                    <Route path="managed-profiles" element={<ManagedProfiles />} />
                    <Route path="listings" element={<OrganizationListings />} />
                    <Route path="calendar" element={<OrganizationAvailability />} />
                    <Route path="bookings" element={<OrganizationBookings />} />
                    <Route path="reviews" element={<OrganizationReviews />} />
                    <Route path="earnings" element={<OrganizationEarnings />} />
                    <Route path="staff" element={<OrganizationStaff />} />
                    <Route path="safety" element={<OrganizationSafety />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              <ScrollToTopButton />
            </ErrorBoundary>
          </ToastProvider>
        </AccessProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}