import { StyleSheet } from 'react-native';

/** For a dialog drawn as paper or a print of its own: leaves out Silk's panel around it. */
export const barePanel = StyleSheet.create({
  panel: { backgroundColor: 'transparent', borderWidth: 0, boxShadow: 'none', overflow: 'visible' },
}).panel;
