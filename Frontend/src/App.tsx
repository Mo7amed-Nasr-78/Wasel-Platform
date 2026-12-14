import { Suspense, useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { useProps } from "./components/PropsProvider";
import { privateHttpClient } from "./api/client/HttpClient";
// Auth Pages
import Account from "./pages/auth/Account";
import Signin from "./pages/auth/Signin";
import Signup from "./pages/auth/Signup";
import ForgetPassword from "./pages/auth/ForgetPassword";
import ResetPassword from "./pages/auth/ResetPassword";
// App Pages
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import Shipments from "./pages/Shipments";
import NewShipment from "./pages/NewShipment";
import NotFound from "./pages/NotFound";
import NoAccess from "./pages/NoAccess";
import OneTimePassword from "./pages/auth/OneTimePassword";
import Shipment from "./pages/Shipment";
import DashLayout from "./pages/dashboard/DashLayout";
import DashHome from "./pages/dashboard/DashHome";
import DashShipments from "./pages/dashboard/DashShipments";
import DashShipmentOffers from "./pages/dashboard/DashShipmentOffers";
import DashShipmentEdit from "./pages/dashboard/DashShipmentEdit";
import DashOffers from "./pages/dashboard/DashOffers";
// External Libraries
import "./i18n";
// Custom hooks
import { useTranslation } from "react-i18next";
import { useRefresh } from "./api/hooks/auth/useRefresh";
import { useSignout } from "./api/hooks/auth/useSignout";
import DashDrivers from "./pages/dashboard/DashDrivers";
import DashTrucks from "./pages/dashboard/DashTrucks";
import DashBalance from "./pages/dashboard/DashBalance";
import DashUsers from "./pages/dashboard/DashUsers";
import DashInvoices from "./pages/dashboard/DashInvoices";
import DashNotifications from "./pages/dashboard/DashNotifications";
import DashVerificationOrders from "./pages/dashboard/DashVerificationOrders";
import DashTracking from "./pages/dashboard/DashTracking";
import DashDeliveryRequests from "./pages/dashboard/DashDeliveryRequests";
import ProfileEdit from "./pages/ProfileEdit";
import { useCurrentUser } from "./api/hooks/user/useCurrentUser";
import HasAccess from "./components/HasAccess";
// Socket connection
import { socket } from "./socket/socket";

const noAuthPages = new Set([
	"/account",
	"/signin",
	"/signup",
	"/forgetpassword",
	"/verification",
	"/resetpassword",
]);

const publicRoutes = [
	{ path: "/", element: <Home /> },
	{ path: "/account", element: <Account /> },
	{ path: "/signin", element: <Signin /> },
	{ path: "/signup", element: <Signup /> },
	{ path: "/forgetpassword", element: <ForgetPassword /> },
	{ path: "/resetpassword", element: <ResetPassword /> },
	{ path: "/no-access", element: <NoAccess /> },
	{ path: "/verification", element: <OneTimePassword /> },
	{ path: "/profile/:username", element: <Profile /> },
	{ path: "/profile/:username/edit", element: <ProfileEdit /> },
	{ path: "/shipments", element: <Shipments /> },
	{ path: "/shipments/:id", element: <Shipment /> },
];

const protectedRoutes = [
	{
		path: "/newShipment",
		element: (
			<HasAccess permissions={["create:shipments"]}>
				<NewShipment />
			</HasAccess>
		),
	},
];

const dashboardRoutes = [
	{
		path: "",
		element: <DashHome />,
		permissions: ["view:dashboard-stats", "view:shipments"],
		logical: "or" as const,
	},
	{
		path: "shipments",
		element: <DashShipments />,
		permissions: ["view:shipments"],
	},
	{
		path: "shipments/:shipmentId",
		element: <DashShipmentOffers />,
		permissions: ["view:shipment-offers"],
	},
	{
		path: "shipments/:shipmentId/edit",
		element: <DashShipmentEdit />,
		permissions: ["update:shipments"],
	},
	{
		path: "offers",
		element: <DashOffers />,
		permissions: ["view:offers", "view:shipment-offers"],
		logical: "or" as const,
	},
	{
		path: "drivers",
		element: <DashDrivers />,
		permissions: ["view:drivers"],
	},
	{
		path: "trucks",
		element: <DashTrucks />,
		permissions: ["view:trucks"],
	},
	{
		path: "balance",
		element: <DashBalance />,
		permissions: ["view:wallets", "view:wallet-balance"],
		logical: "or" as const,
	},
	{
		path: "users",
		element: <DashUsers />,
		permissions: ["view:users"],
	},
	{
		path: "invoices",
		element: <DashInvoices />,
		permissions: ["view:invoices"],
	},
	{
		path: "verification-orders",
		element: <DashVerificationOrders />,
		permissions: ["view:verificationOrders"],
	},
	{
		path: "delivery-requests",
		element: <DashDeliveryRequests />,
		permissions: ["confirm:shipment-delivery"],
	},
	{
		path: "notifications",
		element: <DashNotifications />,
		permissions: ["view:notifications"],
	},
	{
		path: "tracking",
		element: <DashTracking />,
		permissions: ["track:shipments", "view:shipments"],
		logical: "or" as const,
	},
];

function App() {
	const { i18n } = useTranslation();
	const { setIsLoading, setIsAuthInitialized } = useProps();
	const { user } = useProps();

	// set signout into httpClient
	const { mutate: signout } = useSignout();
	privateHttpClient.setLogoutCallback(signout);

	const {
		data: refreshRes,
		mutate: refresh,
		isError: isRefreshError,
		error: refreshError,
		isSuccess: isRefreshSuccess,
	} = useRefresh();

	const { mutate: currentUser } = useCurrentUser();

	useEffect(() => {
		i18n.changeLanguage("ar");
		const currentPath = window.location.pathname;
		if (!noAuthPages.has(currentPath)) {
			setIsLoading(true);
			refresh();
		} else {
			setIsAuthInitialized(true);
		}
	}, [i18n, refresh, setIsAuthInitialized, setIsLoading]);

	// Socket connection
	useEffect(() => {
		if (!user) return;

		const token = privateHttpClient.accessToken;
		socket.auth = {
			token: token,
		};

		socket.connect();

		return () => {
			socket.disconnect();
		};
	}, [user]);

	useEffect(() => {
		if (isRefreshSuccess) {
			privateHttpClient.setAccessToken(refreshRes.data);
			currentUser();
		}

		if (isRefreshError) {
			setIsLoading(false);
			setIsAuthInitialized(true);
		}
	}, [
		isRefreshSuccess,
		isRefreshError,
		refreshError,
		currentUser,
		refreshRes,
		setIsAuthInitialized,
		setIsLoading,
	]);

	return (
		<Suspense>
			<Routes>
				{publicRoutes.map(({ path, element }) => (
					<Route key={path} path={path} element={element} />
				))}

				{protectedRoutes.map(({ path, element }) => (
					<Route key={path} path={path} element={element} />
				))}

				<Route
					path="/dashboard"
					element={
						<HasAccess
							permissions={[
								"view:dashboard-stats",
								"view:shipments",
							]}
							logical="or"
						>
							<DashLayout />
						</HasAccess>
					}
				>
					{dashboardRoutes.map(
						({
							path,
							element,
							permissions,
							logical,
						}) => (
							<Route
								key={path}
								path={path}
								element={
									<HasAccess
										permissions={
											permissions
										}
										logical={logical}
									>
										{element}
									</HasAccess>
								}
							/>
						),
					)}
				</Route>

				<Route path="*" element={<NotFound />} />
			</Routes>
		</Suspense>
	);
}

export default App;
