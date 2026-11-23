import React from 'react';
import { EmergencyBroadcastGateway } from './EmergencyBroadcastGateway';

export { EmergencyBroadcastGateway };
export const EmergencyBroadcastLatencyWidget: React.FC<{
  currentLens?: 'director' | 'chairman' | 'proprietress';
}> = (props) => {
  return <EmergencyBroadcastGateway {...props} />;
};

export default EmergencyBroadcastGateway;
