import { View, Text, Pressable, StyleSheet, Alert } from 'react-native';
import { API_reportRestroom } from '../utils/api';
import { successToast, errorToast } from '../utils/toast';

import { useMMKVBoolean } from '../utils/cache';

interface FeedbackCardProps {
  restroomId: string;
  report: 'busy' | 'broken' | 'nonexistent';
}

export default function FeedbackCard({ restroomId, report }: FeedbackCardProps) {
  const [storageState, setStorageState] = useMMKVBoolean(`restroom.${restroomId}.report.${report}`);

  const submit = async (value: boolean) => {
    setStorageState(value);

    const res = await API_reportRestroom(restroomId, report, value);

    if (res) {
      successToast('Thanks for your feedback!');
    } else {
      errorToast('There was an error with processing your response.');
      setStorageState(undefined);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.questionText}>
        {
          {
            busy: 'Is this restroom currently busy?',
            broken: 'Does this restroom have broken equipment?',
            nonexistent: 'Does this restroom exist?',
          }[report]
        }
      </Text>
      <View style={[styles.answerBox, storageState !== undefined ? styles.disabled : []]}>
        <Pressable
          disabled={storageState !== undefined}
          onPress={() => {
            submit(report !== 'nonexistent');
          }}>
          <Text style={styles.answerText}>Yes</Text>
        </Pressable>
        <Pressable
          disabled={storageState !== undefined}
          onPress={() => {
            submit(report === 'nonexistent');
          }}>
          <Text style={styles.answerText}>No</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBlockEnd: 24,
  },
  questionText: {
    fontSize: 16,
    marginBlockEnd: 2,
  },
  answerBox: {
    flexDirection: 'row',
    gap: 24,
  },
  answerText: {
    fontSize: 18,
    fontWeight: 700,
    color: '#009966',
  },
  disabled: {
    opacity: 0.5,
  },
});
