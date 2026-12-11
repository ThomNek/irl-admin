export interface NavItem {
  id: string;
  title: string;
  path: string;
  icon: 'statistics' | 'accounts' | 'activities' | 'items' | 'locations' | 'settings';
  badge?: string;
}

export interface SiteConfig {
  name: string;
  shortName: string;
  description: string;
  logo: string;
  adminUser: {
    name: string;
    email: string;
    role: string;
    avatar: string;
  };
  navigation: NavItem[];
}

export const siteConfig: SiteConfig = {
  name: 'InRealLife Admin',
  shortName: 'IRL Admin',
  description: 'Hệ thống quản trị và điều hành ứng dụng mạng xã hội ngoài đời thực InRealLife',
  logo: '/images/logo.svg',
  adminUser: {
    name: 'Nguyễn Văn Thơm',
    email: 'admin@inreallife.vn',
    role: 'Quản trị viên cấp cao',
    avatar: '/images/avatar-admin.svg',
  },
  navigation: [
    {
      id: 'statistics',
      title: 'Thống kê',
      path: '/statistics',
      icon: 'statistics',
      badge: 'Live',
    },
    {
      id: 'accounts',
      title: 'Tài khoản',
      path: '/accounts',
      icon: 'accounts',
    },
    {
      id: 'activities',
      title: 'Hoạt động',
      path: '/activities',
      icon: 'activities',
    },
    {
      id: 'items',
      title: 'Vật phẩm',
      path: '/items',
      icon: 'items',
    },
    {
      id: 'locations',
      title: 'Địa điểm',
      path: '/locations',
      icon: 'locations',
    },
    {
      id: 'settings',
      title: 'Cài đặt',
      path: '/settings',
      icon: 'settings',
    },
  ],
};

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  isUnread: boolean;
}

export const mockNotifications: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Địa điểm công cộng mới',
    message: 'Thành viên Vy vừa đề xuất trạm Công viên Bến Bạch Đằng.',
    time: '5 phút trước',
    isUnread: true,
  },
  {
    id: 'notif-2',
    title: 'Báo cáo vi phạm meetup',
    message: 'Đội săn Quận 1 gửi khiếu nại no-show bùng hẹn.',
    time: '25 phút trước',
    isUnread: true,
  },
  {
    id: 'notif-3',
    title: 'Hệ thống Radar GPS',
    message: 'Cập nhật bản đồ geofence khu vực Hà Nội thành công.',
    time: '2 giờ trước',
    isUnread: false,
  },
];
