import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ChipSelector } from '../ChipSelector';
import { GoalRings } from '../dashboard/GoalRings';
import { HealthScoreCard } from '../dashboard/HealthScoreCard';
import { QuickActions } from '../dashboard/QuickActions';
import { RecoveryCard } from '../dashboard/RecoveryCard';
import { WeeklyChart } from '../dashboard/WeeklyChart';
import { ToastProvider, useToast } from '../Toast';
import { ChartSkeleton, GoalsSkeleton, ScoreCardSkeleton } from '../SkeletonLoader';
import { Screen, SectionHeader } from '../ui';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ canGoBack: () => false, replace: mockReplace }) }));
jest.mock('react-native-chart-kit', () => ({
  LineChart: ({ data }: { data: { datasets: { data: number[] }[] } }) => {
    const NativeText = require('react-native').Text;
    return <NativeText>{data.datasets[0].data.join(',')}</NativeText>;
  },
}));

it('announces selected options and sends the original value', () => {
  const select = jest.fn();
  render(<ChipSelector options={['low_salt', { label: 'Other', value: 'other' }]} selected="other" onSelect={select} />);
  expect(screen.getByLabelText('Other').props.accessibilityState.selected).toBe(true);
  fireEvent.press(screen.getByLabelText('low salt'));
  expect(select).toHaveBeenCalledWith('low_salt');
});

it('routes each goal to its own action', () => {
  const water = jest.fn(), meal = jest.fn(), workout = jest.fn();
  render(<GoalRings summary={{ date: '2026-01-01', calories_logged: 500, water_liters: 1, workout_minutes: 15, meal_count: 1, logs: [] }}
    goals={{ water: 2, calories: 1800, workoutMinutes: 30 }} onAddWater={water} onPressCalories={meal} onPressWorkout={workout} />);
  fireEvent.press(screen.getByLabelText(/Add 250/));
  expect(water).toHaveBeenCalledWith(0.25);
  fireEvent.press(screen.getByLabelText(/Calories 500/));
  fireEvent.press(screen.getByLabelText(/Exercise 15/));
  expect(meal).toHaveBeenCalledTimes(1);
  expect(workout).toHaveBeenCalledTimes(1);
});

it('opens and closes score details', () => {
  render(<HealthScoreCard score={{ score: 62, label: 'Fair', color: '#123456', feedback: [],
    breakdown: { profile: 12, bmi: 20, activity: 20, consistency: 10 } }} />);
  fireEvent.press(screen.getByLabelText(/Health score 62/));
  expect(screen.getByText('Profile completeness')).toBeTruthy();
  fireEvent.press(screen.getByLabelText(/Health score 62/));
  expect(screen.queryByText('Profile completeness')).toBeNull();
});

it('supports quick actions and sleep logging', () => {
  const press = jest.fn();
  render(<>
    <QuickActions actions={[{ key: 'add', label: 'Add meal', icon: 'add', colors: ['red', 'blue'], onPress: press }]} />
    <RecoveryCard recovery={{ score: 70, status: 'Good', color: 'green', insights: ['Rest'], metrics: {} }} onPress={press} />
  </>);
  fireEvent.press(screen.getByLabelText('Add meal'));
  fireEvent.press(screen.getByLabelText(/Log sleep/));
  expect(press).toHaveBeenCalledTimes(2);
});

it('switches chart series and handles absent water data', () => {
  render(<WeeklyChart history={{ labels: [], workout_data: [1,2,3,4,5,6,7], meal_data: [7,6,5,4,3,2,1], data: [] }} />);
  expect(screen.getByText('1,2,3,4,5,6,7')).toBeTruthy();
  fireEvent.press(screen.getByText('Calories'));
  expect(screen.getByText('7,6,5,4,3,2,1')).toBeTruthy();
  fireEvent.press(screen.getByText('Water'));
  expect(screen.getByText('0,0,0,0,0,0,0')).toBeTruthy();
});

it('displays feedback and provides a safe back route from deep links', () => {
  function Trigger() {
    const { showToast } = useToast();
    return <SectionHeader title="Log" actionLabel="Save" onAction={() => showToast('Saved', 'success')} />;
  }
  render(<ToastProvider><Screen title="Details" showBack><Trigger /></Screen></ToastProvider>);
  fireEvent.press(screen.getByText('Save'));
  expect(screen.getByText('Saved')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Go back'));
  expect(mockReplace).toHaveBeenCalledWith('/(tabs)');
});

it('unmounts loading placeholders when the dashboard is ready', () => {
  const view = render(<><ChartSkeleton /><GoalsSkeleton /><ScoreCardSkeleton /></>);
  view.rerender(<Text>Ready</Text>);
  expect(screen.getByText('Ready')).toBeTruthy();
});
