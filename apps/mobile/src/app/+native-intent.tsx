import Constants from 'expo-constants';
import { rewriteSystemPath } from '../utils/system-path';

const scheme = Constants.expoConfig?.scheme;
const schemes = scheme ? [scheme].flat() : [];

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  return rewriteSystemPath(path, schemes);
}
