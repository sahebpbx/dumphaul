import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Truck,
  Package,
  Users,
  Building2,
  FileText,
  DollarSign,
  AlertTriangle,
  Clock,
  CheckCircle,
  TrendingUp,
  Calendar,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '../store';
import { selectActiveLoads, selectCompletedLoads, selectUninvoicedCompletedLoads, selectActiveClients, selectActiveDrivers } from '../store';
import { getExpiryCounts, getAllExpiringItems } from '../services/expiry.js';
import { formatCurrency, formatDate, formatRelativeTime } from '../lib/format.js';
import { StatCard } from '../components/ui';
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, Skeleton, SkeletonCard } from '../components/ui';

const Dashboard = () => {
  const {
    trucks,
    trailers,
    drivers,
    clients,
    loads,
    invoices,
    payrollRuns,
    settings,
  } = useAppStore();

  const activeLoads = useMemo(() => selectActiveLoads({ loads }), [loads]);
  const completedLoads = useMemo(() => selectCompletedLoads({ loads }), [loads]);
  const uninvoicedLoads = useMemo(() => selectUninvoicedCompletedLoads({ loads }), [loads]);
  const activeClients = useMemo(() => selectActiveClients({ clients }), [clients]);
  const activeDrivers = useMemo(() => selectActiveDrivers({ drivers }), [drivers]);

  const availableTrucks = trucks.filter(t => !t.archived && t.status === 'Available').length;
  const onJobTrucks = trucks.filter(t => !t.archived && t.status === 'On Job').length;
  const maintenanceTrucks = trucks.filter(t => !t.archived && t.status === 'Maintenance').length;

  const availableTrailers = trailers.filter(t => !t.archived && t.status === 'Available').length;
  const onJobTrailers = trailers.filter(t => !t.archived && t.status === 'On Job').length;

  const availableDrivers = drivers.filter(d => !d.archived && d.status === 'Available').length;
  const onLoadDrivers = drivers.filter(d => !d.archived && d.status === 'On Load').length;

  const totalTrucks = availableTrucks + onJobTrucks + maintenanceTrucks;
  const totalTrailers = availableTrailers + onJobTrailers;
  const totalDrivers = availableDrivers + onLoadDrivers;

  const expiryCounts = getExpiryCounts(trucks, trailers, drivers);
  const expiringItems = getAllExpiringItems(trucks, trailers, drivers).slice(0, 5);

  // Revenue calculations
  const totalRevenue = invoices
    .filter(i => i.status === 'Paid')
    .reduce((sum, i) => sum + (i.total || 0), 0);
  const outstandingAmount = invoices
    .filter(i => i.status !== 'Paid' && !i.archived)
    .reduce((sum, i) => sum + (i.balance || 0), 0);

  // Upcoming loads (next 7 days)
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const upcomingLoads = activeLoads
    .filter(l => new Date(l.pickupDateTime) >= now && new Date(l.pickupDateTime) <= nextWeek)
    .sort((a, b) => new Date(a.pickupDateTime) - new Date(b.pickupDateTime))
    .slice(0, 5);

  // Recent loads
  const recentLoads = [...loads]
    .filter(l => !l.archived)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  const stats = [
    {
      title: 'Active Loads',
      value: activeLoads.length,
      change: 12,
      changeLabel: 'vs last week',
      icon: Package,
      iconColor: 'blue',
    },
    {
      title: 'Available Trucks',
      value: availableTrucks,
      change: availableTrucks > 0 ? 5 : -10,
      changeLabel: `${onJobTrucks} on job, ${maintenanceTrucks} maintenance`,
      icon: Truck,
      iconColor: 'emerald',
    },
    {
      title: 'Outstanding',
      value: formatCurrency(outstandingAmount),
      change: -8,
      changeLabel: 'vs last month',
      icon: DollarSign,
      iconColor: 'amber',
    },
    {
      title: 'Expiry Alerts',
      value: expiryCounts.total,
      change: expiryCounts.expired > 0 ? 100 : 0,
      changeLabel: `${expiryCounts.expired} expired, ${expiryCounts.expiring} expiring`,
      icon: AlertTriangle,
      iconColor: expiryCounts.expired > 0 ? 'red' : 'amber',
    },
  ];

  const loadStatusColors = {
    Assigned: 'info',
    'In Progress': 'warning',
    Completed: 'success',
    Cancelled: 'gray',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Welcome back! Here's what's happening with your fleet today.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/dispatch/new" className="hidden sm:inline-flex">
            <Button leftIcon={<Loader2 className="w-4 h-4" />}>
              Create Load
            </Button>
          </Link>
          <Link to="/fleet/new" className="hidden sm:inline-flex">
            <Button variant="outline" leftIcon={<Truck className="w-4 h-4" />}>
              Add Truck
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <StatCard
            key={i}
            title={stat.title}
            value={stat.value}
            change={stat.change}
            changeLabel={stat.changeLabel}
            icon={stat.icon}
            iconColor={stat.iconColor}
          />
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Upcoming Loads & Fleet Status */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upcoming Loads */}
          <Card>
            <CardHeader
              action={
                <Link to="/dispatch">
                  <Button variant="ghost" size="sm">View All</Button>
                </Link>
              }
            >
              <CardTitle
                subtitle={`${upcomingLoads.length} loads scheduled this week`}
              >
                Upcoming Loads
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {upcomingLoads.length === 0 ? (
                <div className="p-8 text-center">
                  <Calendar className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                  <p className="text-slate-500 dark:text-slate-400">No loads scheduled this week</p>
                  <Link to="/dispatch/new" className="mt-4 inline-block">
                    <Button leftIcon={<Loader2 className="w-4 h-4" />}>Create Load</Button>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-700">
                  {upcomingLoads.map((load) => (
                    <Link
                      key={load.id}
                      to={`/dispatch/${load.id}`}
                      className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-brand-amber/10 flex items-center justify-center flex-shrink-0">
                          <Package className="w-5 h-5 text-brand-amber" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                            {load.loadNo} - {load.clientName}
                          </p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {formatDate(load.pickupDateTime)} · {load.material}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-right">
                        <Badge variant={loadStatusColors[load.status] || 'default'} size="sm">
                          {load.status}
                        </Badge>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {formatCurrency(load.amount)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Loads */}
          <Card>
            <CardHeader
              action={
                <Link to="/dispatch">
                  <Button variant="ghost" size="sm">View All</Button>
                </Link>
              }
            >
              <CardTitle subtitle={`${loads.filter(l => !l.archived).length} total loads`}>
                Recent Loads
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {recentLoads.length === 0 ? (
                <div className="p-8 text-center">
                  <Package className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                  <p className="text-slate-500 dark:text-slate-400">No loads created yet</p>
                  <Link to="/dispatch/new" className="mt-4 inline-block">
                    <Button leftIcon={<Loader2 className="w-4 h-4" />}>Create Load</Button>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-700">
                  {recentLoads.map((load) => (
                    <Link
                      key={load.id}
                      to={`/dispatch/${load.id}`}
                      className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
                          <Package className="w-5 h-5 text-slate-500" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                            {load.loadNo} - {load.clientName}
                          </p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {formatRelativeTime(load.createdAt)} · {load.status}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-right">
                        <Badge variant={loadStatusColors[load.status] || 'default'} size="sm">
                          {load.status}
                        </Badge>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {formatCurrency(load.amount)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Fleet Status & Alerts */}
        <div className="space-y-6">
          {/* Fleet Status */}
          <Card>
            <CardHeader>
              <CardTitle subtitle={`${trucks.filter(t => !t.archived).length} trucks, ${trailers.filter(t => !t.archived).length} trailers`}>
                Fleet Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-500 dark:text-slate-400">Trucks</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {availableTrucks} available / {onJobTrucks} on job
                  </span>
                </div>
                <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-500"
                    style={{ width: totalTrucks > 0 ? `${(availableTrucks / totalTrucks) * 100}%` : '0%' }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-500 dark:text-slate-400">Trailers</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {availableTrailers} available / {onJobTrailers} on job
                  </span>
                </div>
                <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-500"
                    style={{ width: totalTrailers > 0 ? `${(availableTrailers / totalTrailers) * 100}%` : '0%' }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-500 dark:text-slate-400">Drivers</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {availableDrivers} available / {onLoadDrivers} on load
                  </span>
                </div>
                <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-purple-500 transition-all duration-500"
                    style={{ width: totalDrivers > 0 ? `${(availableDrivers / totalDrivers) * 100}%` : '0%' }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Expiry Alerts */}
          {expiryCounts.total > 0 && (
            <Card className="border-red-200 dark:border-red-900/50">
              <CardHeader className="text-red-600 dark:text-red-400">
                <CardTitle
                  icon={AlertTriangle}
                  iconColor="red"
                  subtitle={`${expiryCounts.expired} expired, ${expiryCounts.expiring} expiring soon`}
                >
                  Expiry Alerts
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-200 dark:divide-slate-700">
                  {expiringItems.map((item) => (
                    <div key={`${item.type}-${item.id}-${item.field}`} className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          item.severity === 'high' ? 'bg-red-100 dark:bg-red-900/30 text-red-600' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-600'
                        }`}>
                          <AlertTriangle className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                            {item.name}
                          </p>
                          <p className="text-sm text-slate-500 dark:text-slate-400">
                            {item.field} - {item.status === 'expired' ? 'Expired' : `Expires in ${Math.ceil((new Date(item.expiryDate) - new Date()) / (1000 * 60 * 60 * 24))} days`}
                          </p>
                        </div>
                      </div>
                      <Badge variant={item.status === 'expired' ? 'danger' : 'warning'} size="sm">
                        {item.status === 'expired' ? 'Expired' : 'Expiring'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              <Link to="/dispatch?new=true">
                <Button variant="outline" className="h-24 flex flex-col gap-2 justify-center">
                  <Loader2 className="w-6 h-6 mx-auto" />
                  <span className="text-sm">Create Load</span>
                </Button>
              </Link>
              <Link to="/fleet?new=true">
                <Button variant="outline" className="h-24 flex flex-col gap-2 justify-center">
                  <Truck className="w-6 h-6 mx-auto" />
                  <span className="text-sm">Add Truck</span>
                </Button>
              </Link>
              <Link to="/invoices?new=true">
                <Button variant="outline" className="h-24 flex flex-col gap-2 justify-center">
                  <FileText className="w-6 h-6 mx-auto" />
                  <span className="text-sm">New Invoice</span>
                </Button>
              </Link>
              <Link to="/payroll?new=true">
                <Button variant="outline" className="h-24 flex flex-col gap-2 justify-center">
                  <DollarSign className="w-6 h-6 mx-auto" />
                  <span className="text-sm">Run Payroll</span>
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;