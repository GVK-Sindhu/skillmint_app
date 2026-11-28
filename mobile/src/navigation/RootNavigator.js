import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';
import { LoadingView } from '../components/UI';

import SplashWelcomeScreen from '../screens/auth/SplashWelcomeScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import RoleSelectionScreen from '../screens/auth/RoleSelectionScreen';
import StudentRegisterScreen from '../screens/auth/StudentRegisterScreen';
import MentorRegisterScreen from '../screens/auth/MentorRegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';

import DashboardScreen from '../screens/student/DashboardScreen';
import LearningTrackScreen from '../screens/student/LearningTrackScreen';
import TrackDetailScreen from '../screens/student/TrackDetailScreen';
import OpportunitiesScreen from '../screens/student/OpportunitiesScreen';
import InsightHubScreen from '../screens/student/InsightHubScreen';
import StudentProfileScreen from '../screens/student/StudentProfileScreen';
import SessionsDiscoveryScreen from '../screens/student/SessionsDiscoveryScreen';
import CommunityScreen from '../screens/student/CommunityScreen';
import NotificationsScreen from '../screens/student/NotificationsScreen';

import MentorDashboardScreen from '../screens/mentor/MentorDashboardScreen';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminUsersScreen from '../screens/admin/AdminUsersScreen';
import AdminContentScreen from '../screens/admin/AdminContentScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function StudentTabs() {
  const { theme } = useAuth();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.mint,
        tabBarInactiveTintColor: theme.secondaryText,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Dashboard: 'home',
            LearningTrack: 'book',
            Opportunities: 'briefcase',
            InsightHub: 'analytics',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Dashboard' }} />
      <Tab.Screen name="LearningTrack" component={LearningTrackScreen} options={{ title: 'Learning Track' }} />
      <Tab.Screen name="Opportunities" component={OpportunitiesScreen} options={{ title: 'Opportunities' }} />
      <Tab.Screen name="InsightHub" component={InsightHubScreen} options={{ title: 'Insight Hub' }} />
    </Tab.Navigator>
  );
}

function MentorTabs() {
  const { theme } = useAuth();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.mint,
        tabBarInactiveTintColor: theme.secondaryText,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            MentorDashboard: 'easel',
            MentorCommunity: 'chatbubbles',
            MentorTracks: 'book',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="MentorDashboard" component={MentorDashboardScreen} options={{ title: 'Mentor Hub' }} />
      <Tab.Screen name="MentorCommunity" component={CommunityScreen} options={{ title: 'Community' }} />
      <Tab.Screen name="MentorTracks" component={LearningTrackScreen} options={{ title: 'Tracks' }} />
    </Tab.Navigator>
  );
}

function AdminTabs() {
  const { theme } = useAuth();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.mint,
        tabBarInactiveTintColor: theme.secondaryText,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarIcon: ({ color, size }) => {
          const icons = {
            AdminOverview: 'stats-chart',
            AdminUsers: 'people',
            AdminContent: 'construct',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="AdminOverview" component={AdminDashboardScreen} options={{ title: 'Overview' }} />
      <Tab.Screen name="AdminUsers" component={AdminUsersScreen} options={{ title: 'Users' }} />
      <Tab.Screen name="AdminContent" component={AdminContentScreen} options={{ title: 'Content' }} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingView label="Starting SkillMint..." />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <>
            <Stack.Screen name="SplashWelcome" component={SplashWelcomeScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
            <Stack.Screen name="StudentRegister" component={StudentRegisterScreen} />
            <Stack.Screen name="MentorRegister" component={MentorRegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </>
        ) : user.role === 'admin' ? (
          <>
            <Stack.Screen name="AdminMain" component={AdminTabs} />
            <Stack.Screen name="StudentProfile" component={StudentProfileScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
          </>
        ) : user.role === 'mentor' ? (
          <>
            <Stack.Screen name="MentorMain" component={MentorTabs} />
            <Stack.Screen name="TrackDetail" component={TrackDetailScreen} />
            <Stack.Screen name="StudentProfile" component={StudentProfileScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="StudentMain" component={StudentTabs} />
            <Stack.Screen name="TrackDetail" component={TrackDetailScreen} />
            <Stack.Screen name="StudentProfile" component={StudentProfileScreen} />
            <Stack.Screen name="SessionsDiscovery" component={SessionsDiscoveryScreen} />
            <Stack.Screen name="Community" component={CommunityScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
