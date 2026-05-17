import React, { createContext, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TouchableOpacity, Text, View } from 'react-native';
import MarketplaceScreen from './src/screens/MarketplaceScreen';
import CartScreen from './src/screens/CartScreen';
import ReviewScreen from './src/screens/ReviewScreen';
import DonateScreen from './src/screens/DonateScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import LoginScreen from './src/screens/LoginScreen';
import AllReviewsScreen from './src/screens/AllReviewsScreen';

export const UserContext = createContext();
export const CartContext = createContext();
export const DonatedItemsContext = createContext();
export const PurchaseHistoryContext = createContext();
export const ReviewsContext = createContext();

const Stack = createNativeStackNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [donatedItems, setDonatedItems] = useState([]);
  const [purchaseHistory, setPurchaseHistory] = useState([]);
  const [localReviews, setLocalReviews] = useState([]);

  const handleLogout = () => {
    setUser(null);
    setCart([]);
  };

  if (!user) {
    return <LoginScreen onLogin={setUser} />;
  }

  const addToCart = (item) => {
    if (!cart.find(i => i._id === item._id)) {
      setCart([...cart, item]);
    }
  };

  const clearCart = () => setCart([]);

  const addDonatedItem = (item) => {
    setDonatedItems(prev => [item, ...prev]);
  };

  const removeDonatedItems = (itemIds) => {
    setDonatedItems(prev => prev.filter(item => !itemIds.includes(item._id)));
  };

  const addToPurchaseHistory = (items, pickupLocation) => {
    const entry = {
      id: `order_${Date.now()}`,
      items: items,
      pickupLocation: pickupLocation,
      date: new Date().toLocaleString(),
    };
    setPurchaseHistory(prev => [entry, ...prev]);
  };

  const addLocalReview = (review) => {
    setLocalReviews(prev => [review, ...prev]);
  };



  return (
    <UserContext.Provider value={{ user, setUser, logout: handleLogout }}>
      <CartContext.Provider value={{ cart, addToCart, clearCart }}>
        <DonatedItemsContext.Provider value={{ donatedItems, addDonatedItem, removeDonatedItems }}>
          <PurchaseHistoryContext.Provider value={{ purchaseHistory, addToPurchaseHistory }}>
            <ReviewsContext.Provider value={{ localReviews, addLocalReview }}>
              <NavigationContainer>
                <Stack.Navigator 
                  initialRouteName="Marketplace"
                  screenOptions={{
                headerStyle: { backgroundColor: '#e05a8d' },
                headerTintColor: '#fff',
                headerTitleStyle: { fontWeight: 'bold' },
              }}
            >
              <Stack.Screen 
                name="Marketplace" 
                component={MarketplaceScreen} 
                options={({ navigation }) => ({
                  title: 'Donate Pls',
                  headerRight: () => (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <TouchableOpacity
                        style={{ marginRight: 12 }}
                        onPress={() => navigation.navigate('Review')}
                      >
                        <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 14 }}>
                          ⭐ Review
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={{ marginRight: 4 }}
                        onPress={() => navigation.navigate('Profile')}
                      >
                        <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 14 }}>
                          👤 Profile
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ),
                })}
              />
              <Stack.Screen name="Cart" component={CartScreen} options={{ title: 'Pickup Point' }} />
              <Stack.Screen name="Review" component={ReviewScreen} options={{ title: 'Proof of Impact' }} />
              <Stack.Screen name="AllReviews" component={AllReviewsScreen} options={{ title: 'All Reviews' }} />
              <Stack.Screen name="Donate" component={DonateScreen} options={{ title: 'Donate an Item' }} />
                  <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'My Profile' }} />
                </Stack.Navigator>
              </NavigationContainer>
            </ReviewsContext.Provider>
          </PurchaseHistoryContext.Provider>
        </DonatedItemsContext.Provider>
      </CartContext.Provider>
    </UserContext.Provider>
  );
}
