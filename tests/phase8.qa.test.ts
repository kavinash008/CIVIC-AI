import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  isAuthorizedCommandCenterUser,
  resolveSafeAdminRole,
} from "../src/utils/adminAuthGuard.ts";
import { AdminScreen } from "../src/components/AdminScreen.tsx";
import { BottomNav } from "../src/components/BottomNav.tsx";
import { ErrorBoundary } from "../src/components/ErrorBoundary.tsx";
import type { UserProfile } from "../src/types.ts";

const makeUser = (overrides: Partial<UserProfile> = {}): UserProfile => ({
  name: "Test User",
  email: "",
  mobile: "",
  avatarUrl: "",
  role: "citizen",
  isLoggedIn: false,
  ...overrides,
});

test("1. Admin auth guard rejects missing, logged-out, and citizen users", () => {
  assert.equal(isAuthorizedCommandCenterUser(undefined), false);
  assert.equal(isAuthorizedCommandCenterUser(null), false);
  assert.equal(resolveSafeAdminRole(undefined), "citizen");
  assert.equal(resolveSafeAdminRole(null), "citizen");

  // Logged-out user even with role=admin must be rejected
  assert.equal(
    isAuthorizedCommandCenterUser(makeUser({ role: "admin", isLoggedIn: false })),
    false
  );
  assert.equal(
    resolveSafeAdminRole(makeUser({ role: "admin", isLoggedIn: false })),
    "citizen"
  );

  // Authenticated citizen must be rejected
  assert.equal(
    isAuthorizedCommandCenterUser(makeUser({ role: "citizen", isLoggedIn: true })),
    false
  );
  assert.equal(
    resolveSafeAdminRole(makeUser({ role: "citizen", isLoggedIn: true })),
    "citizen"
  );

  // Authenticated official & admin must be allowed
  assert.equal(
    isAuthorizedCommandCenterUser(makeUser({ role: "official", isLoggedIn: true })),
    true
  );
  assert.equal(
    resolveSafeAdminRole(makeUser({ role: "official", isLoggedIn: true })),
    "official"
  );
  assert.equal(
    isAuthorizedCommandCenterUser(makeUser({ role: "admin", isLoggedIn: true })),
    true
  );
  assert.equal(
    resolveSafeAdminRole(makeUser({ role: "admin", isLoggedIn: true })),
    "admin"
  );
});

test("2. Direct AdminScreen render blocks unauthorized users and BottomNav hides Command tab", () => {
  const unauthHtml = renderToStaticMarkup(
    React.createElement(AdminScreen, {
      issues: [],
      onUpdateIssueStatus: () => {},
      user: undefined,
    })
  );
  assert.match(unauthHtml, /Command Center Access Restricted/);
  assert.doesNotMatch(unauthHtml, /Er\. Rajesh Kumar/);

  const citizenHtml = renderToStaticMarkup(
    React.createElement(AdminScreen, {
      issues: [],
      onUpdateIssueStatus: () => {},
      user: makeUser({ role: "citizen", isLoggedIn: true }),
    })
  );
  assert.match(citizenHtml, /Command Center Access Restricted/);

  const citizenNavHtml = renderToStaticMarkup(
    React.createElement(BottomNav, {
      currentTab: "home",
      onNavigate: () => {},
      user: makeUser({ role: "citizen", isLoggedIn: true }),
    })
  );
  assert.doesNotMatch(citizenNavHtml, /aria-label="Command Center"/);

  const officialNavHtml = renderToStaticMarkup(
    React.createElement(BottomNav, {
      currentTab: "home",
      onNavigate: () => {},
      user: makeUser({ role: "official", isLoggedIn: true }),
    })
  );
  assert.match(officialNavHtml, /aria-label="Command Center"/);
});

test("3. ErrorBoundary transitions to safe fallback without stack trace and supports retry reset", () => {
  const normalHtml = renderToStaticMarkup(
    React.createElement(
      ErrorBoundary,
      null,
      React.createElement("div", null, "Healthy Content")
    )
  );
  assert.match(normalHtml, /Healthy Content/);

  assert.deepEqual(ErrorBoundary.getDerivedStateFromError(), { hasError: true });

  let resetCalled = false;
  const boundary = new ErrorBoundary({
    children: React.createElement("div", null, "Recovered"),
    fallbackTitle: "Load Error",
    fallbackMessage: "Please retry.",
    onReset: () => {
      resetCalled = true;
    },
  });

  // Simulate error state and verify fallback UI contains no stack trace and has Retry
  boundary.state = { hasError: true, retryCount: 0 };
  const fallbackHtml = renderToStaticMarkup(
    boundary.render() as React.ReactElement
  );
  assert.match(fallbackHtml, /Load Error/);
  assert.match(fallbackHtml, /Retry/);
  assert.doesNotMatch(fallbackHtml, /at Object\.|ErrorBoundary\.ts/);

  // Simulate Retry click -> resets hasError, increments retryCount, calls onReset
  let nextState = { ...boundary.state };
  boundary.setState = (updater: unknown) => {
    if (typeof updater === "function") {
      nextState = {
        ...nextState,
        ...(updater as (prev: typeof nextState) => Partial<typeof nextState>)(
          nextState
        ),
      };
    }
  };
  boundary.handleRetry();
  assert.equal(nextState.hasError, false);
  assert.equal(nextState.retryCount, 1);
  assert.equal(resetCalled, true);
});

test("4. AndroidManifest disables Android Auto Backup", () => {
  const manifestPath = path.resolve(
    process.cwd(),
    "android/app/src/main/AndroidManifest.xml"
  );
  const manifest = fs.readFileSync(manifestPath, "utf8");
  assert.match(manifest, /android:allowBackup="false"/);
  assert.doesNotMatch(manifest, /android:allowBackup="true"/);
});
