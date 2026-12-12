import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { MaterialIcon, ResilientImage } from '../components/BrandMark';
import { usePeerBridge } from '../context/PeerBridgeContext';

export function Messages() {
  const {
    user,
    threads,
    activeThreadId,
    setActiveThreadId,
    markThreadRead,
    sendMessage,
    navigate,
  } = usePeerBridge();

  const [searchTerm, setSearchTerm] = useState('');
  const [messageText, setMessageText] = useState('');
  const [attachedFile, setAttachedFile] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredThreads = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.peerName.toLowerCase().includes(q) ||
        t.shortTopic.toLowerCase().includes(q) ||
        t.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [threads, searchTerm]);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) || threads[0];

  useEffect(() => {
    if (activeThread?.id && activeThread.unread) {
      markThreadRead(activeThread.id);
    }
  }, [activeThread?.id, activeThread?.unread, markThreadRead]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.id, activeThread?.messages.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    if (!messageText.trim() && !attachedFile) return;
    sendMessage(activeThread.id, messageText, attachedFile || undefined);
    setMessageText('');
    setAttachedFile('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const hasPeerReply = activeThread
    ? activeThread.messages.some((m) => m.sender !== 'me')
    : false;

  return (
    <AppShell mobileTitle="Messages">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="bg-surface-container-lowest rounded-card border border-outline-variant shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[680px]">
          {/* Conversation List */}
          <section
            aria-label="Conversations"
            className="md:col-span-4 border-b md:border-b-0 md:border-r border-outline-variant flex flex-col"
          >
            <div className="p-4 border-b border-outline-variant">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h1 className="font-headline text-title-lg text-deep-navy">Peer Messages</h1>
                <span className="font-label text-label-sm text-on-surface-variant truncate">
                  {user.name.split(' ')[0]}
                </span>
              </div>
              <div className="relative flex items-center">
                <MaterialIcon
                  name="search"
                  className="text-[18px] text-on-surface-variant absolute left-3 pointer-events-none"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full rounded-DEFAULT border border-outline-variant bg-surface-container-low pl-9 pr-3 py-2 text-body-md text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
            </div>

            <div className="divide-y divide-outline-variant flex-1 overflow-y-auto">
              {filteredThreads.map((thread) => {
                const isActive = activeThread?.id === thread.id;
                const lastMessage = thread.messages[thread.messages.length - 1];
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => setActiveThreadId(thread.id)}
                    className={`w-full text-left p-4 flex items-start gap-3 transition-colors duration-state-change cursor-pointer ${
                      isActive
                        ? 'bg-primary-95/70 hover:bg-primary-95'
                        : 'hover:bg-surface-container-low'
                    }`}
                  >
                    <ResilientImage
                      src={thread.peerAvatar}
                      alt={thread.peerName}
                      fallbackName={thread.peerName}
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="font-label text-label-lg text-deep-navy truncate">
                            {thread.peerName}
                          </p>
                          {thread.unread && (
                            <span
                              aria-label="Unread messages"
                              className="w-2 h-2 rounded-full bg-primary shrink-0"
                            />
                          )}
                        </div>
                        <span
                          className={`font-label text-label-md tabular-nums shrink-0 ${
                            isActive || thread.unread ? 'text-primary' : 'text-on-surface-variant'
                          }`}
                        >
                          {thread.lastTimestamp}
                        </span>
                      </div>
                      <p
                        className={`font-label text-label-md truncate ${
                          isActive
                            ? 'text-primary'
                            : thread.unread
                            ? 'text-tertiary'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {thread.shortTopic}
                      </p>
                      <p className="font-body text-body-md text-on-surface-variant truncate mt-0.5">
                        {lastMessage ? lastMessage.text : 'No messages yet'}
                      </p>
                    </div>
                  </button>
                );
              })}

              {threads.length === 0 && (
                <div className="p-6 text-center flex flex-col items-center gap-2.5">
                  <MaterialIcon
                    name="forum"
                    className="text-[28px] text-on-surface-variant"
                  />
                  <p className="font-title text-title-sm text-deep-navy">No conversations yet</p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    Start a chat from Explore Requests or My Activities to message BCET peers.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('explore')}
                    className="mt-1 px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:bg-primary-container cursor-pointer"
                  >
                    Explore Requests
                  </button>
                </div>
              )}

              {threads.length > 0 && filteredThreads.length === 0 && (
                <div className="p-6 text-center font-body text-body-md text-on-surface-variant">
                  No conversations match "{searchTerm}".
                </div>
              )}
            </div>
          </section>

          {/* Chat Interface */}
          {activeThread ? (
            <section
              aria-label="Active chat"
              className="md:col-span-8 flex flex-col justify-between bg-surface min-h-[480px]"
            >
              {/* Chat Header */}
              <header className="bg-surface-container-lowest p-4 border-b border-outline-variant flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ResilientImage
                    src={activeThread.peerAvatar}
                    alt={activeThread.peerName}
                    fallbackName={activeThread.peerName}
                    className="w-10 h-10 rounded-full object-cover border border-outline-variant shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-title text-title-md text-deep-navy truncate">
                        {activeThread.peerName}
                      </h2>
                      <MaterialIcon name="verified" className="text-[16px] text-primary shrink-0" />
                    </div>
                    <p className="font-label text-label-md text-on-surface-variant truncate">
                      {activeThread.requestTopic}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      navigate('request-detail', { requestId: activeThread.requestId })
                    }
                    className="px-3 py-1.5 rounded-DEFAULT border border-outline-variant font-label text-label-md text-deep-navy hover:bg-surface-container-low cursor-pointer whitespace-nowrap"
                  >
                    View Request
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('trust-safety')}
                    aria-label="Report or block user"
                    className="p-2 rounded-DEFAULT text-on-surface-variant hover:text-error hover:bg-error-container/30 cursor-pointer"
                  >
                    <MaterialIcon name="flag" className="text-[20px]" />
                  </button>
                </div>
              </header>

              {/* Message Bubbles */}
              <div className="flex-1 p-5 flex flex-col gap-4 overflow-y-auto max-h-[500px]">
                {activeThread.messages.length === 0 ? (
                  <div className="my-auto mx-auto max-w-md text-center bg-surface-container-lowest border border-outline-variant rounded-card p-6 flex flex-col items-center gap-2.5 shadow-sm">
                    <div className="w-11 h-11 rounded-full bg-primary-95 text-primary flex items-center justify-center">
                      <MaterialIcon name="chat_bubble_outline" className="text-[22px]" />
                    </div>
                    <h3 className="font-title text-title-md text-deep-navy">
                      No messages in this conversation yet
                    </h3>
                    <p className="font-body text-body-md text-on-surface-variant">
                      Send a message below to start collaborating with{' '}
                      {activeThread.peerName.split(' ')[0]}. New replies appear here in real time.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="self-center px-3 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label text-label-md">
                      Conversation History
                    </div>

                    {activeThread.messages.map((msg) =>
                      msg.sender === 'me' ? (
                        <div key={msg.id} className="flex items-end gap-2.5 max-w-lg self-end">
                          <div className="bg-primary text-on-primary rounded-card rounded-br-sm p-3.5 shadow-sm">
                            {msg.attachmentName && (
                              <div className="mb-1.5 px-2.5 py-1 rounded-sm bg-on-primary/15 font-mono text-mono-md flex items-center gap-1.5">
                                <MaterialIcon name="attach_file" className="text-[15px]" />
                                <span>{msg.attachmentName}</span>
                              </div>
                            )}
                            <p className="font-body text-body-md whitespace-pre-wrap break-words">
                              {msg.text}
                            </p>
                            <span className="block font-label text-label-md text-on-primary-container mt-1 text-right">
                              {msg.timestamp}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div key={msg.id} className="flex items-end gap-2.5 max-w-lg">
                          <ResilientImage
                            src={activeThread.peerAvatar}
                            alt={activeThread.peerName}
                            fallbackName={activeThread.peerName}
                            className="w-7 h-7 rounded-full object-cover shrink-0"
                          />
                          <div className="bg-surface-container-lowest border border-outline-variant rounded-card rounded-bl-sm p-3.5 shadow-sm">
                            {msg.attachmentName && (
                              <div className="mb-1.5 px-2.5 py-1 rounded-sm bg-surface-container-low border border-outline-variant font-mono text-mono-md text-deep-navy flex items-center gap-1.5">
                                <MaterialIcon name="attach_file" className="text-[15px]" />
                                <span>{msg.attachmentName}</span>
                              </div>
                            )}
                            <p className="font-body text-body-md text-deep-navy whitespace-pre-wrap break-words">
                              {msg.text}
                            </p>
                            <span className="block font-label text-label-md text-on-surface-variant mt-1">
                              {msg.timestamp}
                            </span>
                          </div>
                        </div>
                      )
                    )}

                    {!hasPeerReply && (
                      <div
                        role="status"
                        className="mt-2 self-center w-full max-w-md rounded-card border border-outline-variant bg-surface-container-lowest px-4 py-3 flex items-start gap-3"
                      >
                        <MaterialIcon
                          name="schedule"
                          className="text-[20px] text-on-surface-variant shrink-0 mt-0.5"
                        />
                        <div>
                          <p className="font-label text-label-lg text-deep-navy">
                            No reply received yet
                          </p>
                          <p className="font-body text-body-md text-on-surface-variant">
                            Waiting for {activeThread.peerName.split(' ')[0]} to reply. Your sent
                            messages are saved and new replies will appear here automatically.
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <div className="bg-surface-container-lowest border-t border-outline-variant">
                {attachedFile && (
                  <div className="px-4 pt-3 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-DEFAULT bg-primary-95 text-primary font-mono text-mono-md">
                      <MaterialIcon name="attach_file" className="text-[15px]" />
                      <span>{attachedFile}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setAttachedFile('');
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        aria-label="Remove attachment"
                        className="hover:text-error cursor-pointer"
                      >
                        <MaterialIcon name="close" className="text-[15px]" />
                      </button>
                    </span>
                  </div>
                )}
                <form className="p-4 flex items-center gap-3" onSubmit={handleSend}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => setAttachedFile(e.target.files?.[0]?.name || '')}
                  />
                  <button
                    type="button"
                    aria-label="Attach file"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2.5 rounded-DEFAULT border border-outline-variant text-on-surface-variant hover:text-primary hover:bg-primary-95 cursor-pointer shrink-0"
                  >
                    <MaterialIcon name="attach_file" className="text-[20px]" />
                  </button>
                  <input
                    type="text"
                    required={!attachedFile}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder={`Write a message to ${activeThread.peerName.split(' ')[0]}...`}
                    className="flex-1 rounded-DEFAULT border border-outline-variant bg-surface-container-low px-4 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary-90 focus:outline-none min-w-0"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change cursor-pointer shrink-0"
                  >
                    <span>Send</span>
                    <MaterialIcon name="send" className="text-[18px]" />
                  </button>
                </form>
              </div>
            </section>
          ) : (
            <section
              aria-label="No active chat"
              className="md:col-span-8 flex flex-col items-center justify-center bg-surface p-8 text-center min-h-[480px]"
            >
              <div className="max-w-sm flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary-95 text-primary flex items-center justify-center">
                  <MaterialIcon name="chat" className="text-[24px]" />
                </div>
                <h2 className="font-title text-title-md text-deep-navy">
                  No active conversation selected
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Browse campus help requests or open an offer to start messaging a BCET peer.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('explore')}
                  className="mt-1 px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container cursor-pointer"
                >
                  Explore Requests
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </AppShell>
  );
}
