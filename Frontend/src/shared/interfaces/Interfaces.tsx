export interface Shipment {
	id?: string;
	shipmentId?: string;
	origin: string;
	origin_lat?: number;
	origin_lng?: number;
	destination: string;
	destination_lat?: number;
	destination_lng?: number;
	shipmentType: string;
	packaging: string;
	goodsType: string;
	weight: number;
	length: number;
	height: number;
	width: number;
	chunksCount: number;
	stacking?: boolean;
	pickupAt: Date | undefined;
	deliveryAt: Date | undefined;
	description: string;
	ETA?: string;
	distance?: string;
	trackingLongitude?: string;
	trackingLatitude?: string;
	trackingEta?: string;
	status?:
		| "PENDING"
		| "IN_PROGRESS"
		| "IN_TRANSIT"
		| "DELAYED"
		| "DELIVERED"
		| "CANCELLED";

	urgent: boolean;
	additionalInsurance: boolean;
	twoDrivers: boolean;
	noFriday: boolean;

	budgetType: string;
	suggestedBudget?: number;
	paymentType: string;

	offerCount?: number;
	bestPrice?: number;

	attachments?: [
		{
			attachmentType: string;
			url: string;
		},
	];

	profile?: {
		id: string;
		userId: string;
		first_name: string;
		last_name: string;
	};
	company?: {
		id: string;
		userId?: string;
		companyName: string | null;
	};

	acceptedOffer?: {
		id: string;
		price: number;
		proposal: string;
		status: string;
		createdAt: Date;
		updatedAt: Date;
		profile: {
			username: string;
			first_name: string | null;
			last_name: string | null;
			role: string;
		};
	};
}

export interface Invoice {
	id: string;
	shipmentId: string;
	companyId: string;
	carrierId: string;
	amount: string;
	platformFee: string;
	carrierAmount: string;
	status: string;
	paymentMethod: string;
	issuedAt: string;
	paidAt: string | null;
	releasedAt: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface OfferResponse {
	id: string;
	price: number | string;
	proposal: string;
	status: "PENDING" | "ACCEPTED" | "REJECTED";
	createdAt: string;
	companyId: string;
	profile: {
		username: string;
		first_name: string | null;
		last_name: string | null;
		picture: string;
	};
	shipment: {
		id: string;
		shipmentId: string;
		origin: string;
		destination: string;
		shipmentType: string;
		weight: number;
		length: number;
		width: number;
		height: number;
		packaging: string;
		goodsType: string;
		description: string;
		status:
			| "PENDING"
			| "IN_PROGRESS"
			| "IN_TRANSIT"
			| "DELAYED"
			| "DELIVERED"
			| "CANCELLED";
		pickupAt: string;
		deliveryAt: string;
		urgent: boolean;
		budgetType: string;
		paymentType: string;
		offerCount: number;
		acceptedBy?: {
			first_name: string;
			last_name: string;
			price: string;
		};
	};
}

export interface Attachment {
	id: string;
	shipmentId: string;
	attachmentType: string;
	createAt: string;
	updatedAt: string;
	url: string;
}

export interface SignupForm {
	username: string;
	email: string;
	password: string;
	confirmPassword: string;
}

export interface SigninForm {
	email: string;
	password: string;
}

export interface ResetPasswordForm {
	newPassword: string;
	confirmPassword: string;
}

export interface ShipmentFilter {
	search: string;
	type: string;
	urgent: boolean;
	status: string[] | undefined;
	minWeight: number | undefined;
	maxWeight: number | undefined;
	pickupAt: string | undefined;
	deliveryAt: string | undefined;
	noFriday?: boolean;
	additionalInsurance?: boolean;
	twoDrivers?: boolean;
}

export interface Offer {
	price: number | string;
	proposal: string;
}

export interface ShipmentAttachment {
	id: string;
	url: string;
	attachmentType: string;
	name: string;
	extension: string;
	size: string;
	shipmentId: string;
	createdAt: string;
	updatedAt: string;
}

// Dashboard
export interface StatsResponse {
	shipments: number;
	activeShipment: number;
	completedShipments: number;
	balance: string;
	totalSpent: string;
}

// Driver
export interface Vacation {
	id: string;
	driverId: string;
	from_date: string;
	to_date: string;
	status: string;
	returning: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface Driver {
	id: string;
	driverId: string;
	first_name: string;
	last_name: string;
	age: string;
	national_id: string;
	phone: string;
	picture: string;
	license_front: string;
	license_back: string;
	national_id_card_front: string;
	national_id_card_back: string;
	status: "PENDING" | "AVAILABLE" | "IN_WORK" | "IN_REST";
	verificationStatus: "PENDING" | "VERIFIED";
	companyId: string;
	currentDriverVacation?: Vacation | null;
}

export interface CreateDriverForm {
	first_name: string;
	last_name: string;
	age: string;
	national_id: string;
	phone: string;
	picture: File | null;
	license_front: File | null;
	license_back: File | null;
	national_id_card_front: File | null;
	national_id_card_back: File | null;
}

// Truck
export interface Truck {
	id: string;
	truck_num: string;
	truck_license_front: string;
	truck_license_back: string;
	truck_front: string;
	truck_type: string;
	truck_model: string;
	status: "AVAILABLE" | "IN_WORK" | "IN_MAINTENANCE" | "OUT";
	verificationStatus: "PENDING" | "VERIFIED";
	createdAt: string;
	updatedAt: string;
	companyId: string;
}

export interface UserProfile {
	id: string;
	username: string;
	first_name: string | null;
	last_name: string | null;
	picture: string;
	bio: string | null;
	gender: string | null;
	phone: string | null;
	dateOfBirth: string | null;
	age: number | null;
	commercialRegister: string | null;
	carCount: number | null;
	role: string;
	permissions?: string[];
	isActive: boolean;
	verify: boolean;
	createdAt: string;
	updatedAt: string;
	company_name: string | null;
	userId: string;
}

export interface User {
	id: string;
	email: string;
	password: string;
	stripeAccountId: string | null;
	createdAt: string;
	updatedAt: string;
	profile: UserProfile;
}
