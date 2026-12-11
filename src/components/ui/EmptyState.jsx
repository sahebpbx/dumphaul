import { Truck, Users, Building2, FileText, Calendar, Search, Plus } from 'lucide-react';

const emptyStateConfigs = {
  trucks: {
    icon: Truck,
    title: 'No trucks yet',
    description: 'Add your first truck to start managing your fleet.',
    actionLabel: 'Add Truck',
  },
  trailers: {
    icon: Truck,
    title: 'No trailers yet',
    description: 'Add trailers to pair with your trucks for hauling jobs.',
    actionLabel: 'Add Trailer',
  },
  drivers: {
    icon: Users,
    title: 'No drivers yet',
    description: 'Add drivers to assign them to loads and track their hours.',
    actionLabel: 'Add Driver',
  },
  clients: {
    icon: Building2,
    title: 'No clients yet',
    description: 'Add clients to create loads and generate invoices.',
    actionLabel: 'Add Client',
  },
  vendors: {
    icon: Building2,
    title: 'No vendors yet',
    description: 'Add vendors to track expenses and purchases.',
    actionLabel: 'Add Vendor',
  },
  loads: {
    icon: Calendar,
    title: 'No loads scheduled',
    description: 'Create your first load to start dispatching.',
    actionLabel: 'Create Load',
  },
  invoices: {
    icon: FileText,
    title: 'No invoices yet',
    description: 'Complete loads and generate invoices to bill your clients.',
    actionLabel: 'Generate Invoice',
  },
  payroll: {
    icon: FileText,
    title: 'No payroll runs',
    description: 'Create a payroll run to calculate driver pay for completed loads.',
    actionLabel: 'Create Payroll Run',
  },
  purchases: {
    icon: FileText,
    title: 'No purchases recorded',
    description: 'Add purchases to track expenses against vendors.',
    actionLabel: 'Add Purchase',
  },
  default: {
    icon: Search,
    title: 'No data found',
    description: 'Try adjusting your filters or search terms.',
    actionLabel: null,
  },
};

const EmptyState = ({
  type = 'default',
  title,
  description,
  actionLabel,
  onAction,
  icon: CustomIcon,
  className = '',
}) => {
  const config = emptyStateConfigs[type] || emptyStateConfigs.default;
  const Icon = CustomIcon || config.icon;
  const finalTitle = title || config.title;
  const finalDescription = description || config.description;
  const finalActionLabel = actionLabel || config.actionLabel;

  return (
    <div className={`flex flex-col items-center justify-center text-center py-16 px-4 ${className}`}>
      <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-6">
        <Icon className="w-8 h-8 text-slate-400 dark:text-slate-500" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
        {finalTitle}
      </h3>
      <p className="text-slate-500 dark:text-slate-400 max-w-sm mb-6">
        {finalDescription}
      </p>
      {finalActionLabel && onAction && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-2 px-4 py-2 bg-brand-amber text-slate-900 rounded-lg font-medium hover:bg-brand-amber-hover transition-colors"
        >
          <Plus className="w-4 h-4" />
          {finalActionLabel}
        </button>
      )}
    </div>
  );
};

export default EmptyState;