import Stats from "./components/Stats";
import ActiveShipments from "./components/ActiveShipments";
import RecentOffers from "./components/RecentOffers";
import TrackingPreview from "./components/TrackingPreview";
import DashHeader from "./components/DashHeader";
import DriversInWorkCard from "./components/DriversInWorkCard";
import TrucksInWorkCard from "./components/TrucksInWorkCard";
import { useProps } from "@/components/PropsProvider";

function DashHome() {
	const { user } = useProps();
	const isTransportationCompany =
		user?.companyType === "TRANSPORTATION";

	return (
		<div className="w-full h-full flex flex-col">
			<DashHeader title="الرئيسية"/>

			{/* Scrollable Content */}
			<div className="h-[calc(100%-52px)] overflow-y-auto scrollbar-hidden">
				{/* Stats Section */}
				<Stats />

				{/* Main Grid - 2 columns */}
				<div className="grid grid-cols-12 gap-4 my-4">
					{/* Left Column - Active Shipments (8/12) */}
					<div className="col-span-12 lg:col-span-8 h-full">
						<ActiveShipments />
					</div>

					{/* Right Column - Recent Offers (4/12) */}
					<div className="col-span-12 lg:col-span-4 h-full">
						<RecentOffers />	
					</div>
				</div>

				{/* Tracking and fleet overview */}
				<div className="grid grid-cols-12 gap-4 my-4">
					<div className="col-span-12 lg:col-span-6">
						<TrackingPreview />
					</div>
					{isTransportationCompany && (
						<div className="col-span-12 flex flex-col gap-4 lg:col-span-6 lg:grid lg:h-full lg:min-h-0 lg:grid-rows-2 lg:overflow-hidden">
							<DriversInWorkCard />
							<TrucksInWorkCard />
						</div>
					)}
				</div>

				{/* Footer spacer */}
				<div className="h-4"></div>
			</div>
		</div>
	);
}

export default DashHome;
