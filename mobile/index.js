/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './src/App';
import { name as appName } from './app.json';
import { listenForBackgroundTaps } from './src/lib/reminders';

listenForBackgroundTaps();
AppRegistry.registerComponent(appName, () => App);
