import React from "react";
import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "./ui/AppShell";
import { HomePage } from "./pages/HomePage";
import { DashboardPage } from "./pages/DashboardPage";
import { ResourcesPage } from "./pages/ResourcesPage";
import { ContactPage } from "./pages/ContactPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { StudyPage } from "./pages/StudyPage";
import { ApplicationsPage } from "./pages/ApplicationsPage";
import { AccountPage } from "./pages/AccountPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "dashboard", element: <DashboardPage /> },
      { path: "study", element: <StudyPage /> },
      { path: "applications", element: <ApplicationsPage /> },
      { path: "account", element: <AccountPage /> },
      { path: "resources", element: <ResourcesPage /> },
      { path: "contact", element: <ContactPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
