import React, { useContext, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Platform, TextInput } from 'react-native';
import API_URL from '../api/config';
import { CartContext, DonatedItemsContext, PurchaseHistoryContext, UserContext } from '../../App';
import showAlert from '../utils/alert';

export default function CartScreen({ navigation }) {
  const { cart, clearCart } = useContext(CartContext);
  const { removeDonatedItems } = useContext(DonatedItemsContext);
  const { addToPurchaseHistory } = useContext(PurchaseHistoryContext);
  const { user } = useContext(UserContext);
  const [pickupLocation, setPickupLocation] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      showAlert('Error', 'Your cart is empty');
      return;
    }
    if (!pickupLocation.trim()) {
      showAlert('Error', 'Please enter a delivery address');
      return;
    }

    setLoading(true);
    try {
      // Separate server items from local-only items
      const serverItems = cart.filter(item => !item._id.startsWith('local_'));
      const localItems = cart.filter(item => item._id.startsWith('local_'));

      // Send server items to backend for deletion
      if (serverItems.length > 0) {
        const itemIds = serverItems.map(item => item._id);
        const response = await fetch(`${API_URL}/checkout`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true'
          },
          body: JSON.stringify({
            item_ids: itemIds,
            donatee_id: user?.username || 'anonymous',
            pickup_location: pickupLocation.trim()
          })
        });

        const data = await response.json();
        if (!data.success) {
          showAlert('Error', data.error || 'Failed to checkout');
          setLoading(false);
          return;
        }
      }

      // Remove local donated items from context
      if (localItems.length > 0) {
        const localIds = localItems.map(item => item._id);
        removeDonatedItems(localIds);
      }

      // Save to purchase history
      addToPurchaseHistory([...cart], pickupLocation.trim());

      clearCart();
      showAlert('Success', 'You have ordered 🛒', () => {
        navigation.navigate('Review');
      });
    } catch (error) {
      // If backend unreachable, still process locally
      const localIds = cart.filter(item => item._id.startsWith('local_')).map(item => item._id);
      if (localIds.length > 0) {
        removeDonatedItems(localIds);
      }
      addToPurchaseHistory([...cart], pickupLocation.trim());

      clearCart();
      showAlert('Success', 'You have ordered 🛒', () => {
        navigation.navigate('Marketplace');
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your Items</Text>
      <FlatList
        data={cart}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <View style={styles.itemRow}>
            <Text style={styles.itemName}>{item.title}</Text>
            <Text style={styles.freeTag}>FREE</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No items in cart</Text>}
      />

      <View style={styles.footer}>
        <Text style={styles.label}>Delivery Address:</Text>
        <TextInput
          style={styles.input}
          placeholder="Type your address here..."
          value={pickupLocation}
          onChangeText={setPickupLocation}
        />

        <TouchableOpacity
          style={styles.confirmButton}
          onPress={handleCheckout}
          disabled={loading || cart.length === 0}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.confirmButtonText}>Confirm Order</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9f9f9', padding: 15 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, color: '#333' },
  itemRow: {
    padding: 15, backgroundColor: '#fff', borderRadius: 8, marginBottom: 10, elevation: 1,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  itemName: { fontSize: 16, color: '#444', flex: 1 },
  freeTag: { fontSize: 12, fontWeight: 'bold', color: '#4CAF50' },
  emptyText: { textAlign: 'center', color: '#888', marginTop: 20 },
  footer: { marginTop: 'auto', paddingTop: 20, borderTopWidth: 1, borderColor: '#eee' },
  label: { fontSize: 16, fontWeight: 'bold', marginBottom: 10, color: '#333' },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 15, marginBottom: 20, borderWidth: 1, borderColor: '#ddd', fontSize: 16 },
  confirmButton: { backgroundColor: '#e05a8d', padding: 15, borderRadius: 8, alignItems: 'center' },
  confirmButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
