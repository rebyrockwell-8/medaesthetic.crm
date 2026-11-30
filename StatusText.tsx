import React from 'react';
import {
  CheckCircle2,
  Clock,
  Globe,
  Instagram,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { AppointmentStatus, ChannelType } from '../types/crm';

export const ChannelBadge: React.FC<{ channel: string }> = ({
  channel,
}) => {
  const iconMap: Record<string, React.ReactNode> = {
    'Website Chat': <Globe className="w-3.5 h-3.5 text-[#6D1D3A]" />,
    Instagram: <Instagram className="w-3.5 h-3.5 text-[#9D4463]" />,
    Facebook: <MessageSquare className="w-3.5 h-3.5 text-[#55474D]" />,
    WhatsApp: <MessageCircle className="w-3.5 h-3.5 text-[#2E6F56]" />,
    'Front Desk': <PhoneCall className="w-3.5 h-3.5 text-[#6E5A62]" />,
    'Online Booking': <Sparkles className="w-3.5 h-3.5 text-[#6D1D3A]" />,
  };

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#55474D] whitespace-nowrap">
      {iconMap[channel] || <Globe className="w-3.5 h-3.5" />}
      <span>{channel}</span>
    </span>
  );
};

export const AppointmentStatusLabel: React.FC<{ status: AppointmentStatus }> = ({ status }) => {
  if (status === 'Confirmed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F6B4E] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Confirmed</span>
      </span>
    );
  }
  if (status === 'Pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A5B13] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>Pending</span>
      </span>
    );
  }
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D1D3A] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Completed</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E2A3B] whitespace-nowrap">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      <span>Cancelled</span>
    </span>
  );
};
