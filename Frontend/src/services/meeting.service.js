
import api from "./api";
import server from "../environment";

const MEETING_URL = `${server}/api/v1/meetings`;

export const createMeeting = async () => {
    const { data } = await api.post(MEETING_URL);
    return data.meeting;
};

export const getMeetingHistory = async () => {
    const { data } = await api.get(MEETING_URL);
    return data.meetings;
};

export const getMeeting = async (code) => {
    const { data } = await api.get(
        `${MEETING_URL}/${encodeURIComponent(code)}`
    );
    return data.meeting;
};
