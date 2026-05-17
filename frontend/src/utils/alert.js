import { Alert, Platform } from 'react-native';

const showAlert = (title, message, onPress) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}: ${message}`);
    if (onPress) onPress();
  } else {
    Alert.alert(title, message, onPress ? [{ text: 'OK', onPress }] : undefined);
  }
};

export default showAlert;
