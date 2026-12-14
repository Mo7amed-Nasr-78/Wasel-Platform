import { UserRole, CompanyType } from '@prisma/client';

export enum Permission {
  CREATE_SHIPMENTS = 'create:shipments',
  VIEW_SHIPMENTS = 'view:shipments',
  VIEW_SHIPMENT_OFFERS = 'view:shipment-offers',
  UPDATE_SHIPMENTS = 'update:shipments',
  DELETE_SHIPMENTS = 'delete:shipments',
  DELIVER_SHIPMENTS = 'deliver:shipments',
  CONFIRM_SHIPMENT_DELIVERY = 'confirm:shipment-delivery',
  RELEASE_CARRIER_PAYOUTS = 'release:carrier-payouts',
  TRACK_SHIPMENTS = 'track:shipments',
  ASSIGN_SHIPMENTS = 'assign:shipments',

  VIEW_RECENT_OFFERS = 'view:recent-offers',
  VIEW_OFFERS = 'view:offers',
  VIEW_DETAILED_OFFERS = 'view:detailed:offers',
  CREATE_OFFERS = 'create:offers',
  ACCEPT_OFFERS = 'accept:offers',
  REJECT_OFFERS = 'reject:offers',
  DELETE_OFFERS = 'delete:offers',

  VIEW_DRIVERS = 'view:drivers',
  VIEW_DETAILED_DRIVERS = 'view:detailed:drivers',
  CREATE_DRIVERS = 'create:drivers',
  UPDATE_DRIVERS = 'update:drivers',
  DELETE_DRIVERS = 'delete:drivers',
  ADD_DRIVER_VACATIONS = 'add:driver-vacations',
  RETURN_DRIVER_VACATIONS = 'return:driver-vacations',
  EXTEND_DRIVER_VACATIONS = 'extend:driver-vacations',
  VERIFY_DRIVERS = 'verify:drivers',

  VIEW_TRUCKS = 'view:trucks',
  VIEW_DETAILED_TRUCKS = 'view:detailed:trucks',
  CREATE_TRUCKS = 'create:trucks',
  UPDATE_TRUCKS = 'update:trucks',
  DELETE_TRUCKS = 'delete:trucks',
  COMMENT_ON_TRUCKS = 'comment:trucks',
  VERIFY_TRUCKS = 'verify:trucks',

  VIEW_ADDRESSES = 'view:addresses',
  CREATE_ADDRESSES = 'create:addresses',
  UPDATE_ADDRESSES = 'update:addresses',
  DELETE_ADDRESSES = 'delete:addresses',

  VIEW_INVOICES = 'view:invoices',
  CREATE_INVOICES = 'create:invoices',
  UPDATE_INVOICES = 'update:invoices',
  DELETE_INVOICES = 'delete:invoices',

  VIEW_USERS = 'view:users',
  VIEW_USER_PROFILE = 'view:user-profile',
  UPDATE_USER_PROFILE = 'update:user-profile',
  DELETE_USERS = 'delete:users',
  VIEW_USER_SHIPMENTS = 'view:user-shipments',
  VIEW_USER_OFFERS = 'view:user-offers',
  VIEW_USER_INVOICES = 'view:user-invoices',
  
  VIEW_COMPANIES = 'view:companies',
  VERIFY_COMPANIES = 'verify:companies',
  
  VIEW_VERIFICATION_ORDERS = 'view:verificationOrders',
  VERIFY_COMPANY_DOCUMENTS = 'verify:company-documents',

  VIEW_WALLETS = 'view:wallets',
  VIEW_WALLET_BALANCE = 'view:wallet-balance',
  VIEW_WALLET_TRANSACTIONS = 'view:wallet-transactions',
  TOP_UP_WALLET = 'top-up:wallet',
  TRANSFER_WALLET = 'transfer:wallet',
  WITHDRAW_FROM_WALLET = 'withdraw:wallet',
  CREATE_WALLET_CONNECT_ACCOUNT = 'create:wallet-connect-account',
  VIEW_WALLET_CONNECT_ACCOUNT_LINK = 'view:wallet-connect-account-link',

  VIEW_DASHBOARD_STATS = 'view:dashboard-stats',

  CREATE_PAYMENT_INTENTS = 'create:payment-intents',
  PROCESS_PAYMENT_WEBHOOKS = 'process:payment-webhooks',

  VIEW_NOTIFICATIONS = 'view:notifications',
  MARK_NOTIFICATIONS_AS_READ = 'mark-read:notifications',
  DELETE_NOTIFICATIONS = 'delete:notifications',
}

const COMMON: Permission[] = [
  Permission.VIEW_NOTIFICATIONS,
  Permission.MARK_NOTIFICATIONS_AS_READ,
  Permission.VIEW_USER_PROFILE,
  Permission.UPDATE_USER_PROFILE,
  Permission.VIEW_WALLETS,
  Permission.VIEW_WALLET_BALANCE,
  Permission.VIEW_WALLET_TRANSACTIONS,
  Permission.VIEW_INVOICES,
];

const MANUFACTURER: Permission[] = [
  ...COMMON,
  Permission.CREATE_SHIPMENTS,
  Permission.VIEW_SHIPMENTS,
  Permission.UPDATE_SHIPMENTS,
  Permission.DELETE_SHIPMENTS,
  Permission.TRACK_SHIPMENTS,
  Permission.VIEW_SHIPMENT_OFFERS,
  Permission.VIEW_DETAILED_OFFERS,
  Permission.ACCEPT_OFFERS,
  Permission.REJECT_OFFERS,
  Permission.CONFIRM_SHIPMENT_DELIVERY,
  Permission.VIEW_RECENT_OFFERS,
  Permission.CREATE_ADDRESSES,
  Permission.VIEW_ADDRESSES,
];

const TRANSPORTATION: Permission[] = [
  ...COMMON,
  Permission.VIEW_SHIPMENTS,
  Permission.VIEW_SHIPMENT_OFFERS,
  Permission.CREATE_OFFERS,
  Permission.VIEW_OFFERS,
  Permission.VIEW_DETAILED_OFFERS,
  Permission.TRACK_SHIPMENTS,
  Permission.DELETE_OFFERS,
  Permission.VIEW_RECENT_OFFERS,
  Permission.DELIVER_SHIPMENTS,
  Permission.ASSIGN_SHIPMENTS,
  Permission.VIEW_DRIVERS,
  Permission.VIEW_DETAILED_DRIVERS,
  Permission.CREATE_DRIVERS,
  Permission.VIEW_TRUCKS,
  Permission.VIEW_DETAILED_TRUCKS,
  Permission.CREATE_TRUCKS,
];

const ADMIN: Permission[] = Object.values(Permission);

export function permissionsFor(
  role: UserRole,
  companyType?: CompanyType,
): Permission[] {
  if (role === UserRole.ADMIN) return ADMIN;
  if (role !== UserRole.COMPANY_OWNER) return [];
  if (companyType === CompanyType.MANUFACTURER) return MANUFACTURER;
  if (companyType === CompanyType.TRANSPORTATION) return TRANSPORTATION;
  return [];
}
