
import mongoose, { Schema } from "mongoose";

const meetingSchema = new Schema(
    {
        meetingCode: {
            type: String,
            required: true,
            unique: true
        },

        host: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        participants: [{
            type: Schema.Types.ObjectId,
            ref: "User"
        }],

        title: {
            type: String,
            default: "MeetAI Meeting"
        },

        status: {
            type: String,
            enum: ["active", "ended"],
            default: "active"
        },

        messages: [{
            sender: String,
            text: String,
            timestamp: {
                type: Date,
                default: Date.now
            }
        }],

        transcripts: [{
            userId: {
            type: Schema.Types.ObjectId,
            ref: "User"
            },
            speaker: String,
            text: String,
            timestamp: {
                type: Date,
                default: Date.now
            }
        }],

        screenInsights: [{
            userId: {
                type: Schema.Types.ObjectId,
                ref: "User"
            },

            question: {
                type: String,
                maxlength: 1000
            },

            analysis: {
                type: String,
                maxlength: 6000
            },

            timestamp: {
                type: Date,
                default: Date.now
            }
        }],

        aiSummary: {
            overview: String,

            topicsDiscussed: [String],

            screenOverview: String,

            decisions: [String],

            actionItems: [{
                task: String,
                owner: String,
                deadline: String
            }],

            generatedAt: Date
        },

        summaryStatus: {
            type: String,
            enum: ["idle", "pending", "ready", "failed"],
            default: "idle"
        },

        endedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

meetingSchema.index({ participants: 1 });

const Meeting = mongoose.model("Meeting", meetingSchema);

export { Meeting };
